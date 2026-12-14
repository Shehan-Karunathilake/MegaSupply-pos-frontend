import { Component, OnInit, OnDestroy, DestroyRef, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { OrderService } from '../../services/order';
import { RepairJobService } from '../../services/repair-job';
import { DashboardService } from '../../services/dashboard';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import Chart from 'chart.js/auto';

type LoadState = 'loading' | 'ready' | 'error';
@Component({selector:'app-dashboard',standalone:true,imports:[CommonModule,RouterModule],templateUrl:'./dashboard.html',styleUrl:'./dashboard.css'})
export class Dashboard implements OnInit, OnDestroy {
  private destroyRef = inject(DestroyRef);
  private orderService = inject(OrderService);
  private repairService = inject(RepairJobService);
  private dashboardService = inject(DashboardService);
  readonly isAdmin = localStorage.getItem('userRole') === 'ADMIN';
  salesChart?: Chart;
  private themeObserver?: MutationObserver;
  pendingRepairsCount = 0;
  lowStockCount = 0;
  totalNetProfit = 0;
  todayNetProfit = 0;
  todaySales = 0;
  sales30 = 0;
  hasSales = false;
  salesState: LoadState = 'loading';
  repairState: LoadState = 'loading';
  stockState: LoadState = 'loading';
  ordersState: LoadState = 'loading';
  lowPhones: any[] = [];
  repairQueue: any[] = [];
  recentOrders: any[] = [];
  ngOnInit(): void {
    this.themeObserver = new MutationObserver(() => {
      const chart = this.salesChart;
      if (!chart) return;
      this.renderChart((chart.data.labels ?? []).map(String), [...chart.data.datasets[0].data]);
    });
    this.themeObserver.observe(document.body, {attributes:true, attributeFilter:['data-theme']});
    this.refresh();
  }
  ngOnDestroy(): void { this.themeObserver?.disconnect(); this.salesChart?.destroy(); }
  refresh(): void { this.fetchSalesData(); this.fetchPendingRepairs(); this.fetchLowStockAlerts(); this.fetchRecentOrders(); }
  fetchSalesData(): void {
    this.salesState = 'loading';
    this.dashboardService.getSummary().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({next: res => {
      const summary = res.data || res;
      this.totalNetProfit = summary.totalProfit ?? 0;
      this.todayNetProfit = summary.todayProfit ?? 0;
      this.todaySales = summary.todaySales ?? 0;
      const daily: any[] = summary.daily || [];
      const values = daily.map(day => day.sales);
      this.sales30 = values.reduce((sum, value) => sum + (Number(value) || 0),0);
      this.hasSales = values.some(value => Number(value) !== 0);
      this.salesState = 'ready';
      this.renderChart(daily.map(day => day.date.slice(5)),values);
    },error:()=>{this.salesState='error'; this.salesChart?.destroy(); this.salesChart=undefined;}});
  }
  fetchPendingRepairs(): void {
    this.repairState='loading';
    this.repairService.getAllRepairJobs().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({next: res=>{
      const jobs: any[] = res.data || res || [];
      this.pendingRepairsCount=jobs.filter(j=>j.status==='PENDING').length;
      this.repairQueue=jobs.filter(j=>['PENDING','IN_PROGRESS'].includes(j.status)).slice(0,5);
      this.repairState='ready';
    },error:()=>this.repairState='error'});
  }
  fetchLowStockAlerts(): void {
    this.stockState='loading';
    this.orderService.getAllMobilePhones().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({next:res=>{
      const phones: any[]=res.data || res || [];
      const low=phones.filter(p=>p.stockQuantity < 5).sort((a,b)=>a.stockQuantity-b.stockQuantity);
      this.lowStockCount=low.length; this.lowPhones=low.slice(0,5); this.stockState='ready';
    },error:()=>this.stockState='error'});
  }
  fetchRecentOrders(): void {
    this.ordersState='loading';
    const end=new Date(), start=new Date(end); start.setDate(start.getDate()-29);
    const date=(d:Date)=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
    this.orderService.searchOrders(date(start),date(end)).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({next:res=>{
      const orders: any[]=res.data || res || [];
      this.recentOrders=orders.slice(0,5); this.ordersState='ready';
    },error:()=>this.ordersState='error'});
  }
  renderChart(labels:string[],data:any[]):void {
    this.salesChart?.destroy(); this.salesChart=undefined;
    const canvas=document.getElementById('salesChart') as HTMLCanvasElement | null;
    if(!canvas || !data.some(value=>Number(value)!==0)) return;
    const ctx=canvas.getContext('2d'); if(!ctx) return;
    const styles = getComputedStyle(document.body);
    const labelColor = styles.getPropertyValue('--text-secondary').trim() || '#64748b';
    const lineColor = styles.getPropertyValue('--text-link').trim() || '#2563eb';
    const gridColor = styles.getPropertyValue('--border-color').trim() || '#e2e8f0';
    const gradient=ctx.createLinearGradient(0,0,0,250); gradient.addColorStop(0,'rgba(37,99,235,.24)'); gradient.addColorStop(1,'rgba(37,99,235,.015)');
    this.salesChart=new Chart(canvas,{type:'line',data:{labels,datasets:[{label:'Sales (Rs.)',data,borderColor:lineColor,backgroundColor:gradient,fill:true,tension:.28,borderWidth:2,pointRadius:0,pointHoverRadius:5}]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false}},scales:{x:{grid:{display:false},ticks:{color:labelColor,maxTicksLimit:8}},y:{beginAtZero:true,grid:{color:gridColor},ticks:{color:labelColor}}}}});
  }
}
