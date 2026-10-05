import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
/**
 * Service responsible for managing HTTP communications with the Repair Job backend REST API.
 * Handles the retrieval, creation, modification, deletion, and public tracking of mobile repair records.
 *
 * @author K.A.S.S. Karunathillake (Reg: 123598878)
 */
@Injectable({
  providedIn: 'root',
})
export class RepairJobService {
  /** The base URL for the authenticated repair job API endpoints on the backend */
  private baseUrl = `${environment.apiUrl}/repair-job`;

  constructor(private http: HttpClient) {}

  /**
   * Retrieves the authorization header containing the current JWT access token.
   * This is required to securely access protected backend endpoints.
   *
   * @returns {HttpHeaders} The HTTP headers configured with the Bearer token.
   */
  private getHeaders(): HttpHeaders {
    const token = localStorage.getItem('accessToken');
    return new HttpHeaders({
      Authorization: `Bearer ${token}`,
    });
  }

  /**
   * Fetches all registered repair jobs from the database.
   *
   * @returns {Observable<any>} An observable containing the list of all repair jobs.
   */
  getAllRepairJobs(): Observable<any> {
    return this.http.get(`${this.baseUrl}/get-all`, { headers: this.getHeaders() });
  }

  /**
   * Submits a new repair job record to the backend system.
   * The backend will automatically assign a 'PENDING' status to new jobs.
   *
   * @param {any} repairData The payload containing customer and device issue details.
   * @returns {Observable<any>} An observable representing the success or failure of the operation.
   */
  saveRepairJob(repairData: any): Observable<any> {
    return this.http.post(`${this.baseUrl}/save`, repairData, { headers: this.getHeaders() });
  }

  /**
   * Updates an existing repair job record, including its current repair status.
   *
   * @param {number} id The unique identifier of the repair job to update.
   * @param {any} repairData The updated payload containing the modified details.
   * @returns {Observable<any>} An observable representing the backend response.
   */
  updateRepairJob(id: number, repairData: any): Observable<any> {
    return this.http.put(`${this.baseUrl}/update/${id}`, repairData, {
      headers: this.getHeaders(),
    });
  }

  /**
   * Permanently removes a repair job record from the database.
   *
   * @param {number} id The unique identifier of the repair job to be deleted.
   * @returns {Observable<any>} An observable representing the deletion confirmation.
   */
  deleteRepairJob(id: number): Observable<any> {
    return this.http.delete(`${this.baseUrl}/delete/${id}`, { headers: this.getHeaders() });
  }

  /**
   * Fetches secure repair details via the public API using the UUID tracking code.
   * This endpoint explicitly hits the '/api/v1/public/' route, intentionally bypassing
   * JWT authentication requirements to allow customers to check their own device status.
   *
   * @param {string} trackingCode The unique UUID string scanned from the thermal receipt.
   * @returns {Observable<any>} An observable containing the StandardResponse with job details.
   */
  getRepairJobByTrackingCode(trackingCode: string): Observable<any> {
    return this.http.get(`${environment.apiUrl}/public/track-repair/${trackingCode}`);
  }
}
