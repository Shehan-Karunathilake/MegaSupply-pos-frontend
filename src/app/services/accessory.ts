import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { environment } from '../../environments/environment';
import { Observable } from 'rxjs';

/**
 * Service responsible for HTTP communication with the Accessory API endpoints.
 * Handles standard CRUD operations and bulk data imports.
 * @author K.A.S.S. Karunathillake (Reg: 123598878)
 */
@Injectable({
  providedIn: 'root',
})
export class AccessoryService {
  // The base URL for the accessory API endpoints on the backend
  private baseUrl = `${environment.apiUrl}/accessory`;

  constructor(private http: HttpClient) {}

  /**
   * Helper method to attach the JWT authorization token securely.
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

  /**
   * Records that new units of an accessory have arrived (adds to the current stock).
   * Allowed for every logged-in user. Mapped to POST /api/v1/stock/accessory/{id}/receive
   */
  receiveStock(accessoryId: number, quantity: number): Observable<any> {
    return this.http.post(
      `${environment.apiUrl}/stock/accessory/${accessoryId}/receive`,
      { quantity },
      { headers: this.getHeaders() },
    );
  }

  /**
   * 💡 NEW: Uploads a CSV file for bulk accessory importation.
   * Utilizes FormData to securely transmit the multipart file payload to the backend endpoint.
   * * @param file The physical CSV file selected by the user.
   * @returns An Observable emitting the server's processing summary response.
   */
  importAccessories(file: File): Observable<any> {
    // We create a special 'FormData' box to securely carry the heavy file
    const formData: FormData = new FormData();
    formData.append('file', file); // The name 'file' must strictly match the @RequestParam in Spring Boot

    return this.http.post(`${this.baseUrl}/import`, formData, {
      headers: this.getHeaders(), // Angular automatically handles the multipart/form-data boundary!
    });
  }
}
