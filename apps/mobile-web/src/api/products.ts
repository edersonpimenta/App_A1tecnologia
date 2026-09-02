import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Product } from "@crm-antena1/core";
import { supabase } from "../lib/supabase";

/**
 * Catálogo de produtos: configuração (só admin_gestor edita, por RLS —
 * ver products_write_admin em supabase/migrations/0011). Online-only —
 * é mantido no escritório, não em campo sem sinal.
 */
export function useProducts(includeInactive = false) {
  return useQuery({
    queryKey: ["products", includeInactive],
    queryFn: async () => {
      let query = supabase.from("products").select("*").is("deleted_at", null).order("category").order("name");
      if (!includeInactive) query = query.eq("active", true);
      const { data, error } = await query;
      if (error) throw error;
      return data as Product[];
    },
  });
}

export function useProduct(id: string | undefined) {
  return useQuery({
    queryKey: ["products", "detail", id ?? ""],
    enabled: !!id,
    queryFn: async () => {
      const { data, error } = await supabase.from("products").select("*").eq("id", id).single();
      if (error) throw error;
      return data as Product;
    },
  });
}

export type ProductInput = Pick<Product, "sku" | "name" | "category" | "unit_price" | "unit_cost" | "unit" | "active">;

export function useCreateProduct() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: Partial<ProductInput>) => {
      const { data, error } = await supabase.from("products").insert(input).select("*").single();
      if (error) throw error;
      return data as Product;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["products"] }),
  });
}

export function useUpdateProduct(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: Partial<ProductInput>) => {
      const { data, error } = await supabase.from("products").update(input).eq("id", id).select("*").single();
      if (error) throw error;
      return data as Product;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["products"] }),
  });
}
