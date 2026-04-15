export interface VendorDetails {
  companyName: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  state: string;
  pincode: string;
  country: string;
  gstin: string;
  phone: string;
  email: string;
  website: string;
}

export interface ChallanItem {
  srNo: number;
  itemName: string;
  description: string;
  hsnCode: string;
  quantity: number;
  unit: string;
}

export interface DeliverTo {
  branchName: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state: string;
  pincode: string;
  country: string;
  gstin?: string;
  gstTradeName?: string;
}

export interface DeliveryChallan {
  _id: string;
  challanNumber: string;
  orderId: string | any;
  challanDate: string;
  challanType: 'Sale' | 'Return' | 'Job Work' | 'Others';
  vendorDetails: VendorDetails;
  deliverTo: DeliverTo;
  placeOfSupply: string;
  items: ChallanItem[];
  totalItemsCount: number;
  authorizedSignatory: string;
  status: 'generated' | 'cancelled';
  qrCode?: string;
  verificationUrl?: string;
  generatedBy: string;
  createdAt: string;
  branchId?: string;
  invoiceStatus: 'uninvoiced' | 'invoiced';
  invoiceId?: string | any;
  invoicedAt?: string;
}
