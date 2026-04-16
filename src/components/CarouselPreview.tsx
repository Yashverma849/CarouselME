import React, { useState } from "react";
import { Carousel, generateSlideImage } from "@/src/lib/gemini";
import { buildSlideFilename, getBatchTag, uploadSlideToCloudinary } from "@/src/lib/cloudinary";
import { CarouselSlide } from "./CarouselSlide";
import { Button } from "@/components/ui/button";
import { Download, Loader2, Image as ImageIcon, UploadCloud, Send } from "lucide-react";
import html2canvas from "html2canvas";
import JSZip from "jszip";
import { toast } from "sonner";

interface Props {
  carousel: Carousel;
  onUpdate: (carousel: Carousel) => void;
}

export const CarouselPreview: React.FC<Props> = ({ carousel, onUpdate }) => {
  const [generatingImages, setGeneratingImages] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [publishingTarget, setPublishingTarget] = useState<"test" | "prod" | null>(null);
  const testWebhookUrl = "https://finzarc.app.n8n.cloud/webhook-test/carouselme/publish-instagram";
  const prodWebhookUrl = "https://finzarc.app.n8n.cloud/webhook/carouselme/publish-instagram";

  const slugify = (value: string) =>
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");

  const getSlideBlob = async (index: number) => {
    const element = document.getElementById(`${carousel.id}-slide-${index}`);
    if (!element) {
      throw new Error(`Slide ${index + 1} not found on page.`);
    }

    const canvas = await html2canvas(element, {
      scale: 2,
      useCORS: true,
      backgroundColor: "#000000",
    });
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
    if (!blob) {
      throw new Error(`Failed to capture slide ${index + 1}.`);
    }
    return blob;
  };

  const generateAllImages = async () => {
    setGeneratingImages(true);
    try {
      const results = await Promise.allSettled(
        carousel.slides.map(async (slide) => {
          if (slide.imageUrl) return slide;
          const imageUrl = await generateSlideImage(slide.imagePrompt || slide.title);
          return { ...slide, imageUrl };
        })
      );

      const updatedSlides = carousel.slides.map((originalSlide, index) => {
        const result = results[index];
        if (result.status === "fulfilled") {
          return result.value;
        }
        return originalSlide;
      });

      const failedCount = results.filter((result) => result.status === "rejected").length;
      const successCount = results.length - failedCount;

      onUpdate({ ...carousel, slides: updatedSlides });

      if (failedCount === 0) {
        toast.success("Background images generated!");
      } else if (successCount > 0) {
        toast.error(`${failedCount} image(s) failed. ${successCount} generated successfully.`);
      } else {
        throw new Error("Failed to generate all background images.");
      }
    } catch (error) {
      console.error(error);
      toast.error("Failed to generate images");
    } finally {
      setGeneratingImages(false);
    }
  };

  const downloadCarousel = async () => {
    setDownloading(true);
    const zip = new JSZip();
    try {
      for (let i = 0; i < carousel.slides.length; i++) {
        const blob = await getSlideBlob(i);
        const buffer = await blob.arrayBuffer();
        zip.file(buildSlideFilename(carousel.id, i), buffer);
      }
      const content = await zip.generateAsync({ type: "blob" });
      const link = document.createElement("a");
      link.href = URL.createObjectURL(content);
      link.download = `${slugify(carousel.topic)}__${carousel.id}.zip`;
      link.click();
      toast.success(`Downloaded ZIP for batch ${carousel.id}`);
    } catch (error) {
      console.error(error);
      toast.error("Download failed");
    } finally {
      setDownloading(false);
    }
  };

  const uploadBatchToCloudinary = async () => {
    setUploading(true);
    try {
      const topicSlug = slugify(carousel.topic);
      const uploads = await Promise.all(
        carousel.slides.map(async (_, index) => {
          const blob = await getSlideBlob(index);
          return uploadSlideToCloudinary({
            blob,
            batchId: carousel.id,
            slideIndex: index,
            topicSlug,
          });
        })
      );

      const summary = {
        batchId: carousel.id,
        batchTag: getBatchTag(carousel.id),
        topic: carousel.topic,
        totalSlides: uploads.length,
        assets: uploads,
      };
      await navigator.clipboard.writeText(JSON.stringify(summary, null, 2));
      toast.success(`Uploaded ${uploads.length} slides. Batch info copied to clipboard.`);
    } catch (error) {
      console.error(error);
      toast.error("Cloudinary upload failed. Check env config and upload preset.");
    } finally {
      setUploading(false);
    }
  };

  const triggerWebhook = async (target: "test" | "prod", webhookUrl: string) => {
    if (!webhookUrl) {
      toast.error(`Missing ${target.toUpperCase()} webhook URL in environment config.`);
      return;
    }

    setPublishingTarget(target);
    try {
      const response = await fetch(webhookUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          batchId: carousel.id,
          batchTag: getBatchTag(carousel.id),
          topic: carousel.topic,
          totalSlides: carousel.slides.length,
          triggeredAt: new Date().toISOString(),
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(errorText || "Webhook request failed.");
      }

      toast.success(`${target.toUpperCase()} webhook triggered for batch ${carousel.id}`);
    } catch (error) {
      console.error(error);
      toast.error(`Failed to trigger ${target.toUpperCase()} webhook.`);
    } finally {
      setPublishingTarget(null);
    }
  };

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <div className="flex items-center justify-between mb-8 shrink-0">
        <div className="flex gap-3">
          <Button
            variant="outline"
            onClick={generateAllImages}
            disabled={generatingImages}
            className="rounded-full px-5 border-border hover:bg-white/5 uppercase text-[10px] tracking-widest font-bold"
          >
            {generatingImages ? (
              <Loader2 className="mr-2 h-3 w-3 animate-spin" />
            ) : (
              <ImageIcon className="mr-2 h-3 w-3" />
            )}
            Backgrounds
          </Button>
          <Button
            onClick={downloadCarousel}
            disabled={downloading}
            className="rounded-full px-5 bg-primary hover:bg-primary/90 text-black uppercase text-[10px] tracking-widest font-bold"
          >
            {downloading ? (
              <Loader2 className="mr-2 h-3 w-3 animate-spin" />
            ) : (
              <Download className="mr-2 h-3 w-3" />
            )}
            Download
          </Button>
          <Button
            variant="outline"
            onClick={uploadBatchToCloudinary}
            disabled={uploading}
            className="rounded-full px-5 border-border hover:bg-white/5 uppercase text-[10px] tracking-widest font-bold"
          >
            {uploading ? (
              <Loader2 className="mr-2 h-3 w-3 animate-spin" />
            ) : (
              <UploadCloud className="mr-2 h-3 w-3" />
            )}
            Upload Batch
          </Button>
          <Button
            variant="outline"
            onClick={() => triggerWebhook("test", testWebhookUrl)}
            disabled={publishingTarget !== null || !testWebhookUrl}
            className="rounded-full px-5 border-border hover:bg-white/5 uppercase text-[10px] tracking-widest font-bold"
          >
            {publishingTarget === "test" ? (
              <Loader2 className="mr-2 h-3 w-3 animate-spin" />
            ) : (
              <Send className="mr-2 h-3 w-3" />
            )}
            Trigger Test
          </Button>
          <Button
            variant="outline"
            onClick={() => triggerWebhook("prod", prodWebhookUrl)}
            disabled={publishingTarget !== null || !prodWebhookUrl}
            className="rounded-full px-5 border-border hover:bg-white/5 uppercase text-[10px] tracking-widest font-bold"
          >
            {publishingTarget === "prod" ? (
              <Loader2 className="mr-2 h-3 w-3 animate-spin" />
            ) : (
              <Send className="mr-2 h-3 w-3" />
            )}
            Trigger Prod
          </Button>
        </div>
      </div>

      <div className="flex-1 overflow-x-auto pb-12 snap-x flex items-center gap-8 px-4">
        {carousel.slides.map((slide, index) => (
          <div key={index} className="snap-center">
            <CarouselSlide
              slide={slide}
              index={index}
              total={carousel.slides.length}
              id={carousel.id}
            />
          </div>
        ))}
      </div>
    </div>
  );
};
