import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';

/**
 * Service responsible for HTTP communication with the Accessory API endpoints.
 * @author K.A.S.S. Karunathillake (Reg: 123598878)
 */
@Injectable({
  providedIn: 'root',
})
export class AccessoryService {
  // The base URL for the accessory API endpoints on the backend
  private baseUrl = 'http://localhost:8080/api/v1/accessory';

  constructor(private http: HttpClient) {}

  /**
   * Helper method to attach the JWT authorization token.
   */
  private getHeaders(): HttpHeaders {
    const token = localStorage.getItem('accessToken');
    return new HttpHeaders({
      Authorization: `Bearer ${token}`,
    });
  }

  getAllAccessories(): Observable<any> {
    return this.http.get(`${this.baseUrl}/get-all`, { headers: this.getHeaders() });
  }

  saveAccessory(accessoryData: any): Observable<any> {
    return this.http.post(`${this.baseUrl}/save`, accessoryData, { headers: this.getHeaders() });
  }

  updateAccessory(id: number, accessoryData: any): Observable<any> {
    return this.http.put(`${this.baseUrl}/update/${id}`, accessoryData, {
      headers: this.getHeaders(),
    });
  }

  deleteAccessory(id: number): Observable<any> {
    return this.http.delete(`${this.baseUrl}/delete/${id}`, { headers: this.getHeaders() });
  }
}
