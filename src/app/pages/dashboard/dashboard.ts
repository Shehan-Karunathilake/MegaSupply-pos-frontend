import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { OrderService } from '../../services/order';
import { RepairJobService } from '../../services/repair-job';
import Chart from 'chart.js/auto';

/**
 * Dashboard Component representing the main operational hub of the POS system.
 * Integrates data analytics, real-time sales charts, financial profit tracking (all-time & daily),
 * operational alerts, and session management.
 * * @author K.A.S.S. Karunathillake (Reg: 123598878)
 */
@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
})
export class Dashboard implements OnInit {
  /** Holds the active Chart.js instance for the daily sales analytics */
  salesChart: any;

  /** Tracks the aggregated count of repair jobs currently in a 'PENDING' state */
  pendingRepairsCount: number = 0;

  /** Tracks the aggregated count of inventory items falling below the minimum threshold (< 5) */
  lowStockCount: number = 0;

  /** Stores the cumulative net profit calculated from all historical orders */
  totalNetProfit: number = 0;

  /** 💡 NEW: Stores the net profit calculated exclusively for today's transactions */
  todayNetProfit: number = 0;

  constructor(
    private router: Router,
    private orderService: OrderService,
    private repairService: RepairJobService,
  ) {}

  ngOnInit(): void {
    // Trigger initial data fetches for analytics, financial metrics, and operational alerts
    this.fetchSalesData();
    this.fetchPendingRepairs();
    this.fetchLowStockAlerts();
  }

  /**
   * Securely logs the active user out by clearing the authentication tokens
   * from the local storage and redirecting the application to the login interface.
   */
  logout(): void {
    localStorage.removeItem('accessToken');
    localStorage.clear();

    this.router.navigate(['/login']);
  }

  /**
   * Retrieves the complete list of repair jobs from the backend API and calculates
   * the total number of devices currently waiting in the queue (PENDING state).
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
   * Retrieves the comprehensive inventory of mobile devices and identifies items
   * that require immediate restocking (stock quantity strictly less than 5 units).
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
   * Fetches historical transaction data from the backend to process for business analytics.
   * Dynamically aggregates daily sales revenue, cumulative net profit, and extracts today's profit margin.
   */
  fetchSalesData(): void {
    this.orderService.getAllOrders().subscribe({
      next: (res: any) => {
        const orders = res.data || res || [];
        const salesByDate: any = {};

        // 💡 Reset profit accumulators before iteration to ensure accurate recalculation
        this.totalNetProfit = 0;
        this.todayNetProfit = 0;

        // Capture the current system date string (e.g., "6/27/2026") for chronological comparison
        const todayDateString = new Date().toLocaleDateString();

        // Iterate through transaction history to aggregate daily totals and calculate net profit
        orders.forEach((order: any) => {
          const date = new Date(order.orderDate).toLocaleDateString();

          // Aggregate Revenue for the bar chart
          if (salesByDate[date]) {
            salesByDate[date] += order.totalAmount;
          } else {
            salesByDate[date] = order.totalAmount;
          }

          // Accumulate the finalized net profit for ALL historical data
          this.totalNetProfit += order.totalProfit || 0;

          // 💡 NEW: Filter and accumulate the net profit strictly for today's transactions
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
   * Visually displays the financial sales volume metrics across varying chronological dates.
   * @param labels Array of formatted date strings serving as the X-axis labels.
   * @param data Array of aggregated financial sales totals corresponding to the Y-axis.
   */
  renderChart(labels: string[], data: any[]): void {
    const canvas = document.getElementById('salesChart') as HTMLCanvasElement;

    if (this.salesChart) {
      this.salesChart.destroy();
    }

    this.salesChart = new Chart(canvas, {
      type: 'bar',
      data: {
        labels: labels,
        datasets: [
          {
            label: 'Total Sales Revenue (Rs.)',
            data: data,
            backgroundColor: 'rgba(54, 162, 235, 0.6)',
            borderColor: 'rgba(54, 162, 235, 1)',
            borderWidth: 1,
            borderRadius: 5,
          },
        ],
      },
      options: {
        responsive: true,
        scales: { y: { beginAtZero: true } },
      },
    });
  }
}
