import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FinanceService } from '../../services/finance.service';

@Component({
  selector: 'app-inicio',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './inicio.component.html',
  styleUrls: ['./inicio.component.css']
})
export class InicioComponent implements OnInit {
  resumen: any = null;
  ultimosMovimientos: any[] = [];
  balanceColor = 'text-gray-600';

  constructor(private finance: FinanceService) {}

  ngOnInit() {
    this.cargarDatos();
  }

  cargarDatos() {
    this.resumen = this.finance.getResumen();
    this.ultimosMovimientos = this.finance.getMovimientos().slice(-5).reverse();
    
    // Determinar color del balance
    if (this.resumen) {
      const balance = this.resumen.ingresos - this.resumen.gastos;
      this.balanceColor = balance >= 0 ? 'text-green-600' : 'text-red-600';
    }
  }

  getBalance(): number {
    if (!this.resumen) return 0;
    return this.resumen.ingresos - this.resumen.gastos;
  }
}