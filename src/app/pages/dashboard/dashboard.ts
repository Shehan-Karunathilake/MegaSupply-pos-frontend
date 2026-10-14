import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { OrderService } from '../../services/order';
import { RepairJobService } from '../../services/repair-job';
import { AuthService } from '../../services/auth';
import { clearSession } from '../../services/session';
import Chart from 'chart.js/auto';

/**
 * Dashboard Component representing the main operational hub of the POS system.
 * Integrates data analytics, real-time sales charts, financial profit tracking,
 * operational alerts, strict Role-Based Access Control (RBAC), and dynamic theme switching.
 *
 * @author K.A.S.S. Karunathillake (Reg: 123598878)
 */
@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
})
export class Dashboard implements OnInit {
  /** Holds the active Chart.js instance for the daily sales analytics. */
  salesChart: any;

  /** Tracks the aggregated count of repair jobs currently in a 'PENDING' state. */
  pendingRepairsCount: number = 0;

  /** Tracks the aggregated count of inventory items falling below the minimum threshold (< 5). */
  lowStockCount: number = 0;

  /** Stores the cumulative net profit calculated from all historical orders. */
  totalNetProfit: number = 0;

  /** Stores the net profit calculated exclusively for today's transactions. */
  todayNetProfit: number = 0;

  /**
   * State flag indicating whether the current authenticated user holds 'ADMIN' privileges.
   * Utilized by the template to conditionally render sensitive financial metrics (e.g., Net Profit).
   */
  isAdmin: boolean = false;

  /**
   * State flag to track the active visual theme of the application.
   * Used to dynamically render the correct UI toggle icons (Sun/Moon).
   */
  isDarkMode: boolean = false;

  /**
   * Constructor for dependency injection of required services and routing modules.
   *
   * @param router Handles navigation and redirection.
   * @param orderService Handles backend communications for transactions and inventory metrics.
   * @param repairService Handles backend communications for repair tracking.
   */
  constructor(
    private router: Router,
    private orderService: OrderService,
    private repairService: RepairJobService,
    private authService: AuthService,
  ) {}

  /**
   * Lifecycle hook initialized upon component mounting.
   * Resolves the user's RBAC profile, restores saved theme preferences, and triggers data fetches.
   */
  ngOnInit(): void {
    // Extract the user's role securely stored during the authentication phase
    const role = localStorage.getItem('userRole');

    // Set the authorization flag explicitly checking for 'ADMIN' authority
    this.isAdmin = role === 'ADMIN';

    // -----------------------------------------------------------------
    // THEME INITIALIZATION LOGIC
    // -----------------------------------------------------------------
    // Retrieve the user's previously saved aesthetic preference from local storage
    const savedTheme = localStorage.getItem('mega-supply-theme');

    if (savedTheme === 'dark') {
      this.isDarkMode = true;
      document.body.setAttribute('data-theme', 'dark'); // Apply native dark mode CSS variables
    } else {
      this.isDarkMode = false;
      document.body.setAttribute('data-theme', 'light'); // Default to relaxing light theme
    }

    // Trigger initial parallel data fetches for analytics and operational alerts
    this.fetchSalesData();
    this.fetchPendingRepairs();
    this.fetchLowStockAlerts();
  }

  /**
   * Dynamically toggles the application's visual theme between Light and Dark modes.
   * Manipulates the DOM's data-theme attribute to shift CSS variables and persists the state.
   */
  toggleTheme(): void {
    this.isDarkMode = !this.isDarkMode;

    if (this.isDarkMode) {
      document.body.setAttribute('data-theme', 'dark');
      localStorage.setItem('mega-supply-theme', 'dark'); // Cache preference globally
    } else {
      document.body.setAttribute('data-theme', 'light');
      localStorage.setItem('mega-supply-theme', 'light'); // Cache preference globally
    }
  }

  /**
   * Securely terminates the active user session.
   * Clears all cryptographic tokens and RBAC states from local storage, then redirects to the login portal.
   */
  logout(): void {
    const refreshToken = localStorage.getItem('refreshToken');

    // Ask the server to cancel the refresh token. We do not wait for the answer:
    // the user is logged out on this computer even if the server cannot be reached.
    if (refreshToken) {
      this.authService.logout({ refreshToken }).subscribe({ error: () => {} });
    }

    // Remove only the login session. localStorage.clear() would also delete offline orders
    // that have not been sent to the server yet.
    clearSession();

    this.router.navigate(['/login']);
  }

  /**
   * Retrieves the complete catalog of repair jobs from the backend API.
   * Calculates the total number of devices currently pending diagnostics or repair.
   */
  fetchPendingRepairs(): void {
    this.repairService.getAllRepairJobs().subscribe({
      next: (res: any) => {
        const repairs = res.data || res || [];
        this.pendingRepairsCount = repairs.filter((r: any) => r.status === 'PENDING').length;
      },
      error: (err) => console.error('Failed to retrieve pending repairs metric:', err),
    });
  }

  /**
   * Retrieves the comprehensive inventory of mobile devices.
   * Identifies and counts items that require immediate restocking (stock quantity < 5).
   */
  fetchLowStockAlerts(): void {
    this.orderService.getAllMobilePhones().subscribe({
      next: (res: any) => {
        const phones = res.data || res || [];
        this.lowStockCount = phones.filter((p: any) => p.stockQuantity < 5).length;
      },
      error: (err) => console.error('Failed to retrieve low stock alerts metric:', err),
    });
  }

  /**
   * Fetches historical transaction data from the backend to process business analytics.
   * Dynamically aggregates daily sales revenue, cumulative net profit, and isolates today's profit margin.
   */
  fetchSalesData(): void {
    this.orderService.getAllOrders().subscribe({
      next: (res: any) => {
        const orders = res.data || res || [];
        const salesByDate: any = {};

        // Reset profit accumulators prior to iteration to guarantee calculation accuracy
        this.totalNetProfit = 0;
        this.todayNetProfit = 0;

        // Capture the current system date string for chronological comparison
        const todayDateString = new Date().toLocaleDateString();

        // Iterate through transaction history to aggregate metrics
        orders.forEach((order: any) => {
          const date = new Date(order.orderDate).toLocaleDateString();

          // Aggregate Revenue for the dynamic bar chart representation
          if (salesByDate[date]) {
            salesByDate[date] += order.totalAmount;
          } else {
            salesByDate[date] = order.totalAmount;
          }

          // Accumulate the finalized net profit encompassing all historical data
          this.totalNetProfit += order.totalProfit || 0;

          // Isolate and accumulate the net profit strictly mapping to today's transactions
          if (date === todayDateString) {
            this.todayNetProfit += order.totalProfit || 0;
          }
        });

        const chartLabels = Object.keys(salesByDate);
        const chartData = Object.values(salesByDate);

        this.renderChart(chartLabels, chartData);
      },
      error: (err) => console.error('Failed to retrieve historical sales data for analytics:', err),
    });
  }

  /**
   * Initializes, configures, and renders a dynamic Bar Chart utilizing the Chart.js library.
   * Visually maps financial sales volume metrics across chronological dates.
   * Enhanced with a custom Canvas API linear gradient.
   *
   * @param labels Array of formatted date strings serving as the X-axis mapping.
   * @param data Array of aggregated financial sales totals corresponding to the Y-axis.
   */
  renderChart(labels: string[], data: any[]): void {
    const canvas = document.getElementById('salesChart') as HTMLCanvasElement;
    const ctx = canvas.getContext('2d');

    if (this.salesChart) {
      this.salesChart.destroy();
    }

    // Generate a gentle, relaxing Ocean Blue Gradient using the HTML5 Canvas API
    let gradientBg = 'rgba(59, 130, 246, 0.5)'; // Fallback color
    if (ctx) {
      // Create gradient from top (0) to bottom (400)
      gradientBg = ctx.createLinearGradient(0, 0, 0, 400) as unknown as string;
      (gradientBg as any).addColorStop(0, 'rgba(59, 130, 246, 0.7)'); // Soft ocean blue at the top
      (gradientBg as any).addColorStop(1, 'rgba(59, 130, 246, 0.1)'); // Fades cleanly into the background
    }

    this.salesChart = new Chart(canvas, {
      type: 'bar',
      data: {
        labels: labels,
        datasets: [
          {
            label: 'Total Sales Revenue (Rs.)',
            data: data,
            backgroundColor: gradientBg, // Apply the custom relaxing gradient
            borderColor: '#3b82f6', // Solid ocean blue border
            borderWidth: 1.5,
            borderRadius: 6, // Smooth rounded tops for the bars
            hoverBackgroundColor: '#3b82f6', // Enhance color on mouse hover
          },
        ],
      },
      options: {
        responsive: true,
        plugins: {
          legend: {
            labels: {
              color: '#64748b', // Soft slate grey for readable text on light backgrounds
              font: { family: "'Inter', sans-serif" }
            }
          }
        },
        scales: {
          x: {
            ticks: { color: '#64748b' }, // Soft slate grey text for X-axis
            grid: {
              color: 'rgba(100, 116, 139, 0.1)', // Very faint grey background grid lines
            }
          },
          y: {
            beginAtZero: true,
            ticks: { color: '#64748b' }, // Soft slate grey text for Y-axis
            grid: {
              color: 'rgba(100, 116, 139, 0.1)', // Very faint grey background grid lines
            }
          }
        },
      },
    });
  }
}
