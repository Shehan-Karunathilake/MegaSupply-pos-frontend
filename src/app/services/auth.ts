import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../environments/environment';
import { Observable } from 'rxjs';

/**
 * Service responsible for handling all authentication-related API communications
 * with the Spring Boot backend.
 * @author K.A.S.S. Karunathillake (Reg: 123598878)
 */
@Injectable({
  providedIn: 'root',
})
export class AuthService {
  // Base URL pointing directly to the Spring Boot authentication controller
  private baseUrl = `${environment.apiUrl}/auth`;

  // Injecting HttpClient to enable HTTP communication capabilities
  constructor(private http: HttpClient) {}

  /**
   * Sends user credentials to the backend for verification.
   * On success, retrieves short-lived Access Token and long-lived Refresh Token.
   * * @param authRequest Payload containing username and password.
   * @return Observable containing StandardResponse with token details.
   */
  login(authRequest: any): Observable<any> {
    return this.http.post(`${this.baseUrl}/login`, authRequest);
  }

  /**
   * Requests a brand new Access Token using the stored Refresh Token.
   * * @param refreshRequest Payload containing the current valid refresh token.
   * @return Observable containing StandardResponse with the newly generated access token.
   */
  refreshToken(refreshRequest: any): Observable<any> {
    return this.http.post(`${this.baseUrl}/refresh-token`, refreshRequest);
  }

  /**
   * Cancels the refresh token on the server, so it can never be used again.
   * Mapped to POST /api/v1/auth/logout
   *
   * @param logoutRequest { refreshToken }
   */
  logout(logoutRequest: any): Observable<any> {
    return this.http.post(`${this.baseUrl}/logout`, logoutRequest);
  }
}
