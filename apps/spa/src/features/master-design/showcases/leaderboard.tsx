import {
  Leaderboard,
  LeaderboardContent,
  LeaderboardEnd,
  LeaderboardHeader,
  LeaderboardItem,
  LeaderboardStart,
  LeaderboardTitle,
} from "@/components/ui/leaderboard";

import { useCatalogData } from "../use-catalog-data";
import { Variant, VariantGrid } from "../variant";

const numberFormat = new Intl.NumberFormat();

export const LeaderboardShowcase = () => {
  const { leaderboard, leaderboardTitle } = useCatalogData();
  const max = Math.max(100, ...leaderboard.map((row) => row.value));

  return (
    <VariantGrid>
      <Variant className="w-72" label="sources">
        <Leaderboard className="w-72">
          <LeaderboardHeader>
            <LeaderboardTitle>{leaderboardTitle}</LeaderboardTitle>
          </LeaderboardHeader>
          <LeaderboardContent>
            {leaderboard.map((row) => (
              <LeaderboardItem key={row.label} maxValue={max} value={row.value}>
                <LeaderboardStart>{row.label}</LeaderboardStart>
                <LeaderboardEnd>
                  {numberFormat.format(row.value)}
                </LeaderboardEnd>
              </LeaderboardItem>
            ))}
          </LeaderboardContent>
        </Leaderboard>
      </Variant>
    </VariantGrid>
  );
};
