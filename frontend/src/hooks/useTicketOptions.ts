import { useQuery } from "@tanstack/react-query";
import { metaApi } from "@/lib/api";

export function useTicketOptions() {
  const { data } = useQuery({
    queryKey: ["ticket-options"],
    queryFn: metaApi.getTicketOptions,
    staleTime: Infinity, // los enums no cambian frecuentemente
  });

  return {
    statuses: data?.statuses ?? [],
    priorities: data?.priorities ?? [],
  };
}