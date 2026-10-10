import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../environments/environment';

/**
 * Service responsible for the Customer API endpoints.
 * Every logged-in user (cashiers included) may list and add customers.
 *
 * @author K.A.S.S. Karunathillake (Reg: 123598878)
 */
@Injectable({
  providedIn: 'root',
})
export class CustomerService {
  /** The base URL for the customer endpoints on the backend. */
  private baseUrl = `${environment.apiUrl}/customer`;

  constructor(private http: HttpClient) {}

  /** Helper that attaches the JWT access token to a request. */
  private getHeaders(): HttpHeaders {
    const token = localStorage.getItem('accessToken');
    return new HttpHeaders({
      Authorization: `Bearer ${token}`,
    });
  }

  /** Fetches every customer. Mapped to GET /api/v1/customer/get-all */
  getAllCustomers(): Observable<any> {
    return this.http.get(`${this.baseUrl}/get-all`, { headers: this.getHeaders() });
  }

  /**
   * Creates a new customer (loyalty points always start at 0).
   * Mapped to POST /api/v1/customer/save
   *
   * @param customer { customerName, phoneNumber, email?, address? }
   */
  saveCustomer(customer: any): Observable<any> {
    return this.http.post(`${this.baseUrl}/save`, customer, { headers: this.getHeaders() });
  }
}
