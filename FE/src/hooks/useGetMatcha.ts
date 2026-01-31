import type { Matcha } from "@/types";
import { useQuery } from "@tanstack/react-query";

export const useGetMatcha = () => {
  const API_URL = import.meta.env.VITE_API_URL;
  return useQuery({
    queryKey: ["getMatcha"],
    queryFn: async () => {
      const res = await fetch(`${API_URL}/matcha`);
      const data = await res.json();
      return data;
    },
    select: (data): Matcha => {
      // The structure is based on the provided JSON:
      // data.matchaQty is a string "90"
      // data.matchaInfo.Item has DynamoDB format { S: "..." }

      const qty = parseInt(data.matchaQty);
      const info = data.matchaInfo.Item;

      return {
        matchaQty: qty,
        matchaInfo: {
          name: info.name.S,
          description: info.description.S,
        },
      };
    },
  });
};
