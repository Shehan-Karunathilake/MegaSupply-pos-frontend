import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';

/**
 * Service handling Billing & Order operations.
 * @author K.A.S.S. Karunathillake
 */
@Injectable({
  providedIn: 'root',
})
export class OrderService {
  private baseUrl = 'http://localhost:8080/api/v1';

  constructor(private http: HttpClient) {}

  private getHeaders(): HttpHeaders {
    const token = localStorage.getItem('accessToken');
    return new HttpHeaders({ Authorization: `Bearer ${token}` });
  }

  // 💡 කස්ටමර්ලාව ගේන පාර
  getAllCustomers(): Observable<any> {
    return this.http.get(`${this.baseUrl}/customer/get-all`, { headers: this.getHeaders() });
  }

  // 💡 ෆෝන් ටික ගේන පාර
  getAllMobilePhones(): Observable<any> {
    return this.http.get(`${this.baseUrl}/mobile-phone/get-all`, { headers: this.getHeaders() });
  }

  // 💡 බිල සේව් කරන පාර
  placeOrder(orderData: any): Observable<any> {
    return this.http.post(`${this.baseUrl}/order/place-order`, orderData, {
      headers: this.getHeaders(),
    });
  }

  getAllOrders(): Observable<any> {
    return this.http.get(`${this.baseUrl}/order/get-all`, { headers: this.getHeaders() });
  }

}
