import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';


/**
 * Core service to monitor the application's real-time network connectivity status.
 * Essential for triggering Progressive Web App (PWA) offline billing workflows.
 *
 * @author K.A.S.S. Karunathillake (Reg: 123598878)
 */
@Injectable({
  providedIn: 'root',
})
export class NetworkService {
  /** * Reactive state holding the current network status.
   * Initializes based on the browser's native navigator status.
   */
  private onlineStatus = new BehaviorSubject<boolean>(navigator.onLine);

  constructor() {
    // Listen to native browser events for real-time network drops and reconnections
    window.addEventListener('online', () => this.updateOnlineStatus(true));
    window.addEventListener('offline', () => this.updateOnlineStatus(false));
  }

  /**
   * Updates the reactive network status stream.
   * @param isOnline Boolean indicating true if connected, false if disconnected.
   */
  private updateOnlineStatus(isOnline: boolean): void {
    this.onlineStatus.next(isOnline);
  }

  /**
   * Exposes the network status as an observable for components to subscribe to.
   * @returns Observable boolean stream representing connectivity.
   */
  get isOnline$(): Observable<boolean> {
    return this.onlineStatus.asObservable();
  }

  /**
   * Synchronous check for immediate network evaluation during transaction processing.
   * @returns Current boolean state of the network.
   */
  get isOnline(): boolean {
    return this.onlineStatus.value;
  }
}
