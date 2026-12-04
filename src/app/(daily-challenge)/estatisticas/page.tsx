import { connection } from "next/server";
import { StudentStatistics } from "@/features/daily-challenge/components/student-statistics";
import { officialToday } from "@/features/daily-challenge/official-date";

export const metadata = {
  title: "Estatísticas",
  robots: { index: false, follow: false },
};

export default async function StatisticsPage() {
  await connection();
  return <StudentStatistics date={officialToday()} />;
}

