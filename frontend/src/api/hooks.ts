import {
  keepPreviousData,
  QueryClient,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useNotify } from "../components/Notices";
import { moveDeal } from "../lib/deals";
import { setTeamTimeZone } from "../lib/format";
import { api } from "./client";
import type {
  Contact,
  ContactDetail,
  Dashboard,
  Deal,
  DealDetail,
  DealMove,
  Me,
  Organization,
  OrganizationDetail,
  Resource,
  SearchResults,
} from "./types";

export const createQueryClient = () =>
  new QueryClient({ defaultOptions: { queries: { retry: false } } });

const useList = <T>(resource: Resource) =>
  useQuery({ queryKey: [resource], queryFn: () => api.get<T[]>(resource) });

export const useOrganizations = () => useList<Organization>("organizations");
export const useContacts = () => useList<Contact>("contacts");
export const useDeals = () => useList<Deal>("deals");

const useDetail = <T>(resource: Resource, id: string) =>
  useQuery({ queryKey: [resource, id], queryFn: () => api.get<T>(`${resource}/${id}`) });

export const useOrganization = (id: string) => useDetail<OrganizationDetail>("organizations", id);
export const useContact = (id: string) => useDetail<ContactDetail>("contacts", id);
export const useDeal = (id: string) => useDetail<DealDetail>("deals", id);

export const useMe = () =>
  useQuery({
    queryKey: ["me"],
    queryFn: async () => {
      const me = await api.get<Me>("me");
      setTeamTimeZone(me.time_zone);
      return me;
    },
  });

export const useSearch = (term: string) =>
  useQuery({
    queryKey: ["search", term],
    queryFn: () => api.get<SearchResults>(`search?q=${encodeURIComponent(term)}`),
    enabled: term !== "",
    // Earlier results stay up while the next ones load
    placeholderData: keepPreviousData,
  });

export const useDashboard = () =>
  useQuery({ queryKey: ["dashboard"], queryFn: () => api.get<Dashboard>("dashboard") });

// Any change can affect any screen, so everything is refetched
export function useSave(resource: Resource, id?: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: object) =>
      id === undefined ? api.post(resource, body) : api.patch(`${resource}/${id}`, body),
    onSuccess: () => queryClient.invalidateQueries(),
  });
}

export function useRemove(resource: Resource) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api.delete(`${resource}/${id}`),
    onSuccess: (_, id) => {
      queryClient.removeQueries({ queryKey: [resource, String(id)] });
      return queryClient.invalidateQueries();
    },
  });
}

export function useMoveDeal() {
  const queryClient = useQueryClient();
  const notify = useNotify();
  const mutation = useMutation({
    mutationKey: ["move"],
    // Moves are saved one at a time, in order
    scope: { id: "move" },
    mutationFn: ({ id, ...body }: DealMove & { id: number; previous?: Deal[] }) =>
      api.post(`deals/${id}/move`, { stage: body.stage, position: body.position }),
    onError: (_, { previous }) => {
      queryClient.setQueryData(["deals"], previous);
      notify("The move could not be saved, so the card is back where it was.", "error");
    },
    onSettled: () => {
      if (queryClient.isMutating({ mutationKey: ["move"] }) === 1)
        return queryClient.invalidateQueries();
    },
  });

  // Show the move at once, then save it
  return (id: number, stage: DealMove["stage"], position: number) => {
    void queryClient.cancelQueries({ queryKey: ["deals"] });
    const previous = queryClient.getQueryData<Deal[]>(["deals"]);
    if (previous) queryClient.setQueryData(["deals"], moveDeal(previous, id, stage, position));
    mutation.mutate({ id, stage, position, previous });
  };
}
