export interface EscrowTransactionRow {
  id: string;
  receipt_code: string;
  buyer_id: string;
  buyer_name: string;
  pool_id: string;
  pool_title: string;
  amount: number;
  payment_method: string;
  upi_id: string | null;
  loan_pre_approved_label: string;
  status: string;
  created_at: Date | string;
  refunded_at: Date | string | null;
}

export interface EscrowTransactionView {
  id: string;
  receiptCode: string;
  buyerId: string;
  buyerName: string;
  poolId: string;
  poolTitle: string;
  amount: number;
  paymentMethod: string;
  upiId: string | null;
  loanPreApprovedLabel: string;
  status: string;
  createdAt: string;
  refundedAt: string | null;
}

export interface DealBookingRow {
  id: string;
  pool_id: string;
  buyer_id: string;
  dealer_id: string | null;
  fulfillment_mode: string;
  scheduled_date: string;
  scheduled_slot: string;
  delivery_address: string;
  contact_phone: string;
  proforma_quote_code: string;
  status: string;
  created_at: Date | string;
}

export interface DealBookingView {
  id: string;
  poolId: string;
  buyerId: string;
  dealerId: string | null;
  fulfillmentMode: string;
  scheduledDate: string;
  scheduledSlot: string;
  deliveryAddress: string;
  contactPhone: string;
  proformaQuoteCode: string;
  status: string;
  createdAt: string;
}

export interface EmiPreviewView {
  showroomPrice: number;
  downPaymentPct: number;
  downPaymentAmount: number;
  loanPrincipal: number;
  annualRatePercent: number;
  tenureMonths: number;
  estimatedMonthlyEmi: number;
}
