import { useLocalSearchParams } from "expo-router";
import { TeamFormScreen } from "@/features/teams";

export default function EditTeamRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <TeamFormScreen teamId={id} />;
}
