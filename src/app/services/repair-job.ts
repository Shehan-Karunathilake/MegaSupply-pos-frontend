import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';

/**
 * Service responsible for HTTP communication with the Repair Job API endpoints.
 * @author K.A.S.S. Karunathillake (Reg: 123598878)
 */
@Injectable({
  providedIn: 'root',
})
export class RepairJobService {
  // The base URL for the repair job API endpoints on the backend
  private baseUrl = 'http://localhost:8080/api/v1/repair-job';

  constructor(private http: HttpClient) {}

  private getHeaders(): HttpHeaders {
    const token = localStorage.getItem('accessToken');
    return new HttpHeaders({
      Authorization: `Bearer ${token}`,
    });
  }

  getAllRepairJobs(): Observable<any> {
    return this.http.get(`${this.baseUrl}/get-all`, { headers: this.getHeaders() });
  }

  saveRepairJob(repairData: any): Observable<any> {
    return this.http.post(`${this.baseUrl}/save`, repairData, { headers: this.getHeaders() });
  }

  updateRepairJob(id: number, repairData: any): Observable<any> {
    return this.http.put(`${this.baseUrl}/update/${id}`, repairData, {
      headers: this.getHeaders(),
    });
  }

  deleteRepairJob(id: number): Observable<any> {
    return this.http.delete(`${this.baseUrl}/delete/${id}`, { headers: this.getHeaders() });
  }
}
