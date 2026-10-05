import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { environment } from '../../environments/environment';
import { Observable } from 'rxjs';

/**
 * Service responsible for managing inventory category data.
 * Handles HTTP communications with the Spring Boot backend API.
 * @author K.A.S.S. Karunathillake (Reg: 123598878)
 */
@Injectable({
  providedIn: 'root',
})
export class CategoryService {
  // Base API URL for category operations
  private baseUrl = `${environment.apiUrl}/categories`;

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

  /**
   * Sends a new category object to the Spring Boot backend to be saved.
   * Uses HTTP POST method targeting the /save endpoint.
   * @param categoryData The new category details from the UI form.
   * @returns Observable containing the API response.
   */
  saveCategory(categoryData: any): Observable<any> {
    // Retrieve the securely stored access token
    const token = localStorage.getItem('accessToken');

    // Attach the token to the request headers
    const headers = new HttpHeaders({
      Authorization: `Bearer ${token}`,
    });

    // Make the POST request to the backend (/save endpoint)
    return this.http.post(`${this.baseUrl}/save`, categoryData, { headers });
  }
  /**
   * Sends a DELETE request to remove a category.
   * @param categoryId The ID of the category to be deleted.
   * @returns Observable containing the API response.
   */
  deleteCategory(categoryId: number): Observable<any> {
    const token = localStorage.getItem('accessToken');
    const headers = new HttpHeaders({
      Authorization: `Bearer ${token}`,
    });

    // 💡 Note the URL matches the backend mapping: /delete/{id}
    return this.http.delete(`${this.baseUrl}/delete/${categoryId}`, { headers });
  }

  /**
   * Sends a PUT request to update an existing category.
   * @param categoryId The ID of the category to be updated.
   * @param categoryData The updated category details.
   * @returns Observable containing the API response.
   */
  updateCategory(categoryId: number, categoryData: any): Observable<any> {
    const token = localStorage.getItem('accessToken');
    const headers = new HttpHeaders({
      Authorization: `Bearer ${token}`,
    });

    // 💡 Note the PUT method and the /update/{id} endpoint
    return this.http.put(`${this.baseUrl}/update/${categoryId}`, categoryData, { headers });
  }
}
