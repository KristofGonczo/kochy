import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { tripDetail } from "@/db/schema";
import { InferSelectModel } from "drizzle-orm/table";

export type TripDetail = InferSelectModel<typeof tripDetail>;

const TripDetailCard = ({ detail }: { detail: TripDetail }) => (
  <Card className="rounded-2xl" size="sm">
    <CardHeader>
      <CardTitle>{detail.type}</CardTitle>
    </CardHeader>
    <CardContent>
      <pre className="overflow-x-auto whitespace-pre-wrap wrap-break-word font-mono text-xs">
        {JSON.stringify(detail.data, null, 2)}
      </pre>
    </CardContent>
  </Card>
);

export default TripDetailCard;
