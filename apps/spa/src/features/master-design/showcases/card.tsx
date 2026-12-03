import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import { useCatalogData } from "../use-catalog-data";

export const CardShowcase = () => {
  const { card } = useCatalogData();

  return (
    <div className="grid gap-6 sm:grid-cols-2">
      <Card>
        <CardHeader description={card.description} title={card.title} />
        <CardContent className="text-muted-foreground text-sm/6">
          {card.body}
        </CardContent>
        <CardFooter className="gap-2">
          <Button intent="outline" size="sm">
            Cancel
          </Button>
          <Button size="sm">Invite</Button>
        </CardFooter>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Current plan</CardTitle>
          <CardDescription>Renews on Aug 30, 2026</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center gap-2">
          <Badge intent="success">{card.planBadge}</Badge>
          <span className="text-muted-foreground text-sm/6">
            {card.planMeta}
          </span>
        </CardContent>
      </Card>
    </div>
  );
};
