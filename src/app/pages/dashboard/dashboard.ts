import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { OrderService } from '../../services/order';
import Chart from 'chart.js/auto';

/**
 * Dashboard Component representing the main operational hub.
 * Integrates data analytics, daily sales charts, and session management.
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

  /** Holds the Chart.js instance */
  salesChart: any;

  constructor(
    private router: Router,
    private orderService: OrderService
  ) {}

  ngOnInit(): void {
    // Component එක Load වෙද්දිම ප්‍රස්තාරයට ඕන දත්ත ටික ගේන්න කියනවා
    this.fetchSalesData();
  }

  /**
   * Securely logs the user out by clearing the authentication tokens
   * from local storage and redirecting to the login screen.
   */
  logout(): void {
    localStorage.removeItem('accessToken');
    localStorage.clear();

    this.router.navigate(['/login']);
  }

  /**
   * Fetches historical order data from the backend to process for analytics.
   * Aggregates the total sales amounts grouped by specific dates.
   */
  fetchSalesData(): void {
    this.orderService.getAllOrders().subscribe({
      next: (res: any) => {
        const orders = res.data || res || [];
        const salesByDate: any = {};

        // දින අනුව බිල්පත් වල එකතුව ගණනය කිරීම
        orders.forEach((order: any) => {
          const date = new Date(order.orderDate).toLocaleDateString();

          if (salesByDate[date]) {
            salesByDate[date] += order.totalAmount;
          } else {
            salesByDate[date] = order.totalAmount;
          }
        });

        const chartLabels = Object.keys(salesByDate); // X අක්ෂයට දින
        const chartData = Object.values(salesByDate); // Y අක්ෂයට මුදල්

        this.renderChart(chartLabels, chartData);
      },
      error: (err) => console.error('Error fetching data for chart:', err)
    });
  }

  /**
   * Initializes and renders a Bar Chart using Chart.js.
   * Displays the financial sales volume across varying dates.
   * * @param labels Array of formatted date strings for the X-axis.
   * @param data Array of aggregated sales totals for the Y-axis.
   */
  renderChart(labels: string[], data: any[]): void {
    const canvas = document.getElementById('salesChart') as HTMLCanvasElement;

    // කලින් ප්‍රස්තාරයක් තිබ්බා නම් ඒක මකනවා (Refresh වෙද්දි දෙකක් හැදෙන එක නවත්වන්න)
    if (this.salesChart) {
      this.salesChart.destroy();
    }

    // අලුත් ප්‍රස්තාරය අඳිනවා
    this.salesChart = new Chart(canvas, {
      type: 'bar',
      data: {
        labels: labels,
        datasets: [{
          label: 'Total Sales (Rs.)',
          data: data,
          backgroundColor: 'rgba(54, 162, 235, 0.6)',
          borderColor: 'rgba(54, 162, 235, 1)',
          borderWidth: 1,
          borderRadius: 5
        }]
      },
      options: {
        responsive: true,
        scales: {
          y: {
            beginAtZero: true
          }
        }
      }
    });
  }
}
