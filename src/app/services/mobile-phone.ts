import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { environment } from '../../environments/environment';
import { Observable } from 'rxjs';

/**
 * Service responsible for HTTP communication with the Mobile Phone API endpoints.
 * Acts as the bridge between the Angular UI and the Spring Boot backend.
 * * @author K.A.S.S. Karunathillake (Reg: 123598878)
 */
@Injectable({
  providedIn: 'root',
})
export class MobilePhoneService {
  // The base URL for the mobile phone API endpoints on the backend
  private baseUrl = `${environment.apiUrl}/mobile-phone`;

  constructor(private http: HttpClient) {}

  /**
   * Helper method to attach the JWT authorization token to HTTP headers.
   * Ensures secure communication with protected backend endpoints.
   * @returns HttpHeaders object containing the Bearer token.
   */
  private getHeaders(): HttpHeaders {
    const token = localStorage.getItem('accessToken');
    return new HttpHeaders({
      Authorization: `Bearer ${token}`,
    });
  }

  /**
   * Fetches all registered mobile phones from the database.
   * Mapped to GET /api/v1/mobile-phones/all
   */
  getAllMobilePhones(): Observable<any> {
    return this.http.get(`${this.baseUrl}/get-all`, { headers: this.getHeaders() });
  }

  /**
   * Submits a new mobile phone record to the database.
   * Mapped to POST /api/v1/mobile-phones/save
   * @param phoneData The mobile phone details payload.
   */
  saveMobilePhone(phoneData: any): Observable<any> {
    return this.http.post(`${this.baseUrl}/save`, phoneData, { headers: this.getHeaders() });
  }

  /**
   * Updates an existing mobile phone record.
   * Mapped to PUT /api/v1/mobile-phones/update/{id}
   * @param phoneId The ID of the mobile phone to update.
   * @param phoneData The updated mobile phone details.
   */
  updateMobilePhone(phoneId: number, phoneData: any): Observable<any> {
    return this.http.put(`${this.baseUrl}/update/${phoneId}`, phoneData, {
      headers: this.getHeaders(),
    });
  }

  /**
   * Removes a mobile phone record from the database.
   * Mapped to DELETE /api/v1/mobile-phones/delete/{id}
   * @param phoneId The ID of the mobile phone to delete.
   */
  deleteMobilePhone(phoneId: number): Observable<any> {
    return this.http.delete(`${this.baseUrl}/delete/${phoneId}`, { headers: this.getHeaders() });
  }

  /**
   * Records that new units of a phone have arrived (adds to the current stock).
   * Allowed for every logged-in user. Mapped to POST /api/v1/stock/mobile-phone/{id}/receive
   */
  receiveStock(phoneId: number, quantity: number): Observable<any> {
    return this.http.post(
      `${environment.apiUrl}/stock/mobile-phone/${phoneId}/receive`,
      { quantity },
      { headers: this.getHeaders() },
    );
  }
}
