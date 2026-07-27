import { api } from '@/services/api';

export const paymentService = {
  getPaymentByInvoice: async (invoiceId: string) => {
    const r = await api.get(`/payments/client/by-invoice/${invoiceId}`);
    return r.data;
  },

  getPaymentById: async (id: string) => {
    const r = await api.get(`/payments/client/${id}`);
    return r.data;
  },

  markPaidWithProof: async (id: string, data: { paymentReference?: string; notes?: string; proof?: File }) => {
    const form = new FormData();
    if (data.paymentReference) form.append('paymentReference', data.paymentReference);
    if (data.notes) form.append('notes', data.notes);
    if (data.proof) form.append('proof', data.proof);
    const r = await api.post(`/payments/client/${id}/pay-with-proof`, form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return r.data;
  },
};
