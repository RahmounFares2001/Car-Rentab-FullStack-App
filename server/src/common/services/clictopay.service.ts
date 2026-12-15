import { Injectable } from '@nestjs/common';
import axios from 'axios';

@Injectable()
export class ClicToPayService {
  private get apiUrl() {
    return process.env.KONNECT_API_URL;
  }
  private get apiKey() {
    return process.env.KONNECT_API_KEY;
  }
  private get walletId() {
    return process.env.KONNECT_WALLET_ID;
  }

  async registerOrder(params: {
    orderNumber: string;
    amountMillimes: number;
    returnUrl: string;
    failUrl: string;
    description: string;
  }) {
    const payload: Record<string, string | number> = {
      userName: this.apiKey,
      password: this.walletId,
      orderNumber: params.orderNumber,
      amount: params.amountMillimes,
      currency: '788',
      returnUrl: params.returnUrl,
      failUrl: params.failUrl,
      description: params.description,
      language: 'fr',
      pageView: 'DESKTOP',
    };

    const formBody = Object.keys(payload)
      .map((k) => `${encodeURIComponent(k)}=${encodeURIComponent(String(payload[k]))}`)
      .join('&');

    const response = await axios.post(`${this.apiUrl}/register.do`, formBody, {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      timeout: 15000,
    });

    if (!response.data?.orderId || !response.data?.formUrl) {
      throw new Error(response.data?.errorMessage || 'ClicToPay did not return orderId/formUrl');
    }

    return response.data as { orderId: string; formUrl: string };
  }

  async getOrderStatus(paymentRef: string) {
    const formBody = new URLSearchParams({
      userName: this.apiKey,
      password: this.walletId,
      orderId: paymentRef,
      language: 'fr',
    }).toString();

    const response = await axios.post(`${this.apiUrl}/getOrderStatusExtended.do`, formBody, {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    });

    return response.data;
  }
}
