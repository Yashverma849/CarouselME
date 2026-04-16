import React from "react";
import { CalendarEntry } from "@/src/lib/gemini";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { format, parseISO } from "date-fns";
import { Calendar as CalendarIcon, Video, Layout, FileText } from "lucide-react";

interface Props {
  entries: CalendarEntry[];
}

const TypeIcon = ({ type }: { type: string }) => {
  switch (type) {
    case "carousel":
      return <Layout className="h-4 w-4" />;
    case "reel":
      return <Video className="h-4 w-4" />;
    default:
      return <FileText className="h-4 w-4" />;
  }
};

export const ContentCalendar: React.FC<Props> = ({ entries }) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
      {entries.map((entry, index) => (
        <Card key={index} className="bg-card border-border hover:border-primary/50 transition-colors group rounded-xl">
          <CardHeader className="pb-2">
            <div className="flex justify-between items-start mb-3">
              <div className="flex items-center gap-2 text-[10px] text-muted-foreground uppercase tracking-widest">
                <CalendarIcon className="h-3 w-3" />
                {format(parseISO(entry.date), "MMM d")}
              </div>
              <Badge variant="outline" className="capitalize flex gap-1 items-center bg-zinc-900/50 border-border text-[10px] tracking-widest px-2 py-0 h-5">
                <TypeIcon type={entry.type} />
                {entry.type}
              </Badge>
            </div>
            <CardTitle className="text-lg font-serif font-normal group-hover:text-primary transition-colors">
              {entry.topic}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground leading-relaxed font-light">
              {entry.description}
            </p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
};
