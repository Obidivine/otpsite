// frontend/lib/queries.ts
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from './api';

import type {
  CatalogResponse,
  SessionDetails,
  RentResponse,
  BalanceResponse, // <-- Make sure this is imported
  TransactionsResponse,
  TopupInitResponse,
  SessionsListResponse,
  PaystackInitResponse
} from '@/types/api';

// ... other hooks ...

export function useBalance(options?: any) {
  return useQuery<BalanceResponse>({ // <-- Add <BalanceResponse> here
    queryKey: ['balance'],
    queryFn: async () => {
      const { data } = await api.get<BalanceResponse>('/api/v1/wallet/balance'); // <-- And here
      return data;
    },
    staleTime: 0,
    refetchOnWindowFocus: true,
    ...options,
  });
}

export function useCatalog(service: string) {
  return useQuery({
    queryKey: ['catalog', service],
    queryFn: async () => {
      const { data } = await api.get<CatalogResponse>(
        `/api/v1/catalog?service=${service}`
      );
      return data;
    },
    enabled: !!service,
  });
}

export function useSession(phoneNumber: string) {
  return useQuery({
    queryKey: ['session', phoneNumber],
    queryFn: async () => {
      const { data } = await api.get<SessionDetails>(
        `/api/v1/sessions/${encodeURIComponent(phoneNumber)}`
      );
      return data;
    },
    enabled: !!phoneNumber,
    refetchInterval: 3000,
  });
}

export function useTransactions() {
  return useQuery({
    queryKey: ['transactions'],
    queryFn: async () => {
      const { data } = await api.get<TransactionsResponse>('/api/v1/wallet/transactions');
      return data;
    },
  });
}

export function useUserSessions() {
  return useQuery({
    queryKey: ['sessions'],
    queryFn: async () => {
      const { data } = await api.get<SessionsListResponse>('/api/v1/sessions');
      return data;
    },
    refetchInterval: 5000, // Refresh every 5s so expiry updates live
  });
}

export function useRentNumber() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ service, country }: { service: string; country: string }) => {
      const { data } = await api.post<RentResponse>('/api/v1/sessions/rent', {
        service,
        country,
      });
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['balance'] });
    },
  });
}

export function useTopupInit() {
  return useMutation({
    mutationFn: async ({ amountCents }: { amountCents: number }) => {
      const { data } = await api.post<TopupInitResponse>('/api/v1/wallet/topup/init', {
        amountCents,
      });
      return data;
    },
  });
}

/* export function useTopupCheckout() {
  return useMutation({
    mutationFn: async ({ txRef }: { txRef: string }) => {
      const { data } = await api.post<{
        success: boolean;
        txRef: string;
        amountNGN: number;
        checkoutUrl: string;
      }>('/api/v1/wallet/topup/checkout', { txRef });
      return data;
    },
  });
}

// Add this to frontend/lib/queries.ts

export function usePaystackInit() {
  return useMutation({
    mutationFn: async ({ amountCents }: { amountCents: number }): Promise<PaystackInitResponse> => {
      const { data } = await api.post('/api/v1/wallet/paystack/init', {
        amountCents,
      });
      return data;
    },
  });
} */

export function useCancelSession() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (phoneNumber: string) => {
      const { data } = await api.post(`/api/v1/sessions/${encodeURIComponent(phoneNumber)}/cancel`);
      return data;
    },
    onSuccess: () => {
      // Refresh dashboard data
      queryClient.invalidateQueries({ queryKey: ['balance'] });
      queryClient.invalidateQueries({ queryKey: ['sessions'] });
    },
  });
}



export function useResendNumber() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (phoneNumber: string) => {
      const { data } = await api.post(`/api/v1/sessions/${encodeURIComponent(phoneNumber)}/resend`);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['balance'] });
      queryClient.invalidateQueries({ queryKey: ['sessions'] });
      queryClient.invalidateQueries({ queryKey: ['session'] });
    },
  });
}

export function useRequestWithdrawal() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: { amountCents: number; bankName: string; accountNumber: string; accountName: string }) => {
      const res = await api.post('/api/v1/wallet/withdraw', data);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['balance'] });
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
    },
  });
}

export function usePlatformRating() {
  return useQuery({
    queryKey: ['platform_rating'],
    queryFn: async () => {
      const { data } = await api.get('/api/v1/public/reviews');
      return data;
    },
  });
}

export function useReferralStats() {
  return useQuery({
    queryKey: ['referral_stats'],
    queryFn: async () => {
      const { data } = await api.get('/api/v1/auth/referral-stats');
      return data;
    },
  });
}


export function useProducts(category: string) {
  return useQuery({
    queryKey: ['products', category],
    queryFn: async () => {
      const { data } = await api.get(`/api/v1/products?category=${category}`);
      return data;
    },
    enabled: !!category,
  });
}

export function useBuyProduct() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: { productId: string; deliveryEmail: string; deliveryWhatsapp: string }) => {
      const res = await api.post('/api/v1/products/buy', data);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['balance'] });
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
    },
  });
}

export function useCustomRequest() {
  return useMutation({
    mutationFn: async (data: { type: string; platform?: string; details?: string; whatsappNumber: string }) => {
      const res = await api.post('/api/v1/products/custom-request', data);
      return res.data;
    },
  });
}

export function useSocialLogs() {
  return useQuery({
    queryKey: ['social_logs'],
    queryFn: async () => {
      const { data } = await api.get('/api/v1/social-logs');
      return data;
    },
  });
}

export function useBuySocialLog() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: { logId: string; deliveryEmail: string; deliveryWhatsapp: string }) => {
      const res = await api.post('/api/v1/social-logs/buy', data);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['balance'] });
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
    },
  });
}


export function useNotifications() {
  return useQuery({
    queryKey: ['notifications'],
    queryFn: async () => {
      const { data } = await api.get('/api/v1/notifications');
      return data;
    },
    refetchInterval: 60000, // Check for new notifications every 60 seconds
  });
}

export function useMarkNotificationRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await api.post(`/api/v1/notifications/${id}/read`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });
}


export function useRentals() {
  return useQuery({
    queryKey: ['rentals'],
    queryFn: async () => {
      const { data } = await api.get('/api/v1/rentals');
      return data;
    },
    refetchInterval: 10000, 
  });
}

export function useRentalProducts() {
  return useQuery({
    queryKey: ['rental_products'],
    queryFn: async () => {
      const { data } = await api.get('/api/v1/products?category=rentals');
      return data;
    },
  });
}


export function useBoostServices() {
  return useQuery({
    queryKey: ['boost_services'],
    queryFn: async () => {
      const { data } = await api.get('/api/v1/boost/services');
      return data;
    },
    staleTime: 60000,
  });
}

export function useBoostOrders() {
  return useQuery({
    queryKey: ['boost_orders'],
    queryFn: async () => {
      const { data } = await api.get('/api/v1/boost/orders');
      return data;
    },
    refetchInterval: 15000,
  });
}

export function useCreateBoostOrder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: { serviceId: number; link: string; quantity: number }) => {
      const { data } = await api.post('/api/v1/boost/orders', payload);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['balance'] });
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      queryClient.invalidateQueries({ queryKey: ['boost_orders'] });
    },
  });
}


export function useGiftCatalog() {
  return useQuery({
    queryKey: ['gift_catalog'],
    queryFn: async () => {
      const { data } = await api.get('/api/v1/gifts');
      return data;
    },
    staleTime: 60000,
  });
}

export function useGiftZones() {
  return useQuery({
    queryKey: ['gift_zones'],
    queryFn: async () => {
      const { data } = await api.get('/api/v1/gifts/zones');
      return data;
    },
    staleTime: 600000,
  });
}

export function useGiftOrders() {
  return useQuery({
    queryKey: ['gift_orders'],
    queryFn: async () => {
      const { data } = await api.get('/api/v1/gifts/orders');
      return data;
    },
    refetchInterval: 15000,
  });
}

export function useGiftOrderDetail(reference: string) {
  return useQuery({
    queryKey: ['gift_order', reference],
    queryFn: async () => {
      const { data } = await api.get(`/api/v1/gifts/orders/${encodeURIComponent(reference)}`);
      return data;
    },
    enabled: !!reference,
    refetchInterval: 15000,
  });
}

export function useCreateGiftOrder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: any) => {
      const { data } = await api.post('/api/v1/gifts/orders', payload);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['balance'] });
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      queryClient.invalidateQueries({ queryKey: ['gift_orders'] });
    },
  });
}

export function useSettings() {
  return useQuery({
    queryKey: ['settings'],
    queryFn: async () => {
      const { data } = await api.get('/api/v1/settings');
      return data;
    },
  });
}

export function useSwitchCurrency() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (currency: 'NGN' | 'USD' | 'EUR') => {
      const { data } = await api.post('/api/v1/settings/currency', { currency });
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['settings'] });
      queryClient.invalidateQueries({ queryKey: ['balance'] });
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
    },
  });
}

export function useChangePassword() {
  return useMutation({
    mutationFn: async (payload: { currentPassword: string; newPassword: string }) => {
      const { data } = await api.post('/api/v1/settings/password', payload);
      return data;
    },
  });
}

export function usePaymentMethods(currency: string) {
  return useQuery({
    queryKey: ['payment_methods', currency],
    queryFn: async () => {
      const { data } = await api.get(`/api/v1/wallet/payment-methods?currency=${currency}`);
      return data;
    },
    enabled: !!currency,
  });
}

export function useInitTopup() {
  return useMutation({
    mutationFn: async (payload: { provider: string; amountMinor: number }) => {
      const { data } = await api.post('/api/v1/wallet/topup/init', payload);
      return data as { success: boolean; txRef: string; provider: string; currency: string; redirectUrl: string };
    },
  });
}

export function useRecheckTopup() {
  return useMutation({
    mutationFn: async (txRef: string) => {
      const { data } = await api.post('/api/v1/wallet/topup/recheck', { txRef });
      return data;
    },
  });
}