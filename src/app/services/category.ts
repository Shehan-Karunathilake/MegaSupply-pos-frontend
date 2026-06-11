import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';

/**
 * Service responsible for managing inventory category data.
 * Handles HTTP communications with the Spring Boot backend API.
 */
@Injectable({
  providedIn: 'root',
})
export class CategoryService {
  // Base API URL for category operations
  private baseUrl = 'http://localhost:8080/api/v1/categories';

  constructor(private http: HttpClient) {}

  /**
   * Retrieves all categories from the database.
   * Attaches the JWT access token for authorization.
   * @returns Observable containing the list of categories.
   */
  getAllCategories(): Observable<any> {
    // Retrieve the securely stored access token
    const token = localStorage.getItem('accessToken');

    // Attach the token to the request headers
    const headers = new HttpHeaders({
      Authorization: `Bearer ${token}`,
    });

    // Make the GET request to the backend
    return this.http.get(this.baseUrl, { headers });
  }
}
