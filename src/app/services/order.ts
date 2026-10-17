import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

/**
 * Service handling Billing & Order operations.
 * Manages customer data, mobile phone retrieval for checkout, order processing,
 * and securely fetching financial PDF reports.
 *
 * @author K.A.S.S. Karunathillake
 */
@Injectable({
  providedIn: 'root',
})
export class OrderService {
  private baseUrl = environment.apiUrl;

  constructor(private http: HttpClient) {}

  /**
   * Helper method to attach the JWT authorization token securely.
   */
  private getHeaders(): HttpHeaders {
    const token = localStorage.getItem('accessToken');
    return new HttpHeaders({ Authorization: `Bearer ${token}` });
  }

  // Retrieve active customers for the billing UI
  getAllCustomers(): Observable<any> {
    return this.http.get(`${this.baseUrl}/customer/get-all`, { headers: this.getHeaders() });
  }

  // Retrieve available mobile phones for the checkout cart
  getAllMobilePhones(): Observable<any> {
    return this.http.get(`${this.baseUrl}/mobile-phone/get-all`, { headers: this.getHeaders() });
  }

  // Process a new transaction
  placeOrder(orderData: any): Observable<any> {
    return this.http.post(`${this.baseUrl}/order/place-order`, orderData, {
      headers: this.getHeaders(),
    });
  }

  // Retrieve all historical orders for the transaction history table
  getAllOrders(): Observable<any> {
    return this.http.get(`${this.baseUrl}/order/get-all`, { headers: this.getHeaders() });
  }

  /**
   * 💡 NEW: Calls the backend to generate and download the Sales & Profit PDF Report.
   * CRITICAL: The 'responseType' must be explicitly set to 'blob' to handle binary file streams correctly.
   * * @returns Observable containing the raw Blob data of the PDF file.
   */
  /**
   * Retrieves ONLY the orders placed between two dates (both included), newest first.
   * Lighter than getAllOrders() once the shop has thousands of orders.
   * Mapped to GET /api/v1/order/search?from=YYYY-MM-DD&to=YYYY-MM-DD
   *
   * @param from The first day, "YYYY-MM-DD".
   * @param to   The last day, "YYYY-MM-DD".
   */
  searchOrders(from: string, to: string): Observable<any> {
    const params = new HttpParams().set('from', from).set('to', to);
    return this.http.get(`${this.baseUrl}/order/search`, { headers: this.getHeaders(), params });
  }

  exportSalesToPDF(): Observable<Blob> {
    return this.http.get(`${this.baseUrl}/order/export/pdf`, {
      headers: this.getHeaders(),
      responseType: 'blob', // Instructs Angular HTTP Client not to parse the response as JSON
    });
  }
}
