import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { Subscription } from 'rxjs';
import { FinanceService, Movimiento } from '../../services/finance.service';

@Component({
  selector: 'app-historial',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './historial.component.html',
  styleUrls: ['./historial.component.css']
})
export class HistorialComponent implements OnInit, OnDestroy {
  // Datos
  movimientos: Movimiento[] = [];
  movimientosFiltrados: Movimiento[] = [];
  
  // Filtros
  filtroTipo: string = '';
  filtroCategoria: string = '';
  filtroTexto: string = '';
  
  // Estadísticas
  totalIngresos: number = 0;
  totalGastos: number = 0;
  balanceTotal: number = 0;
  
  // UI States
  cargando: boolean = true;
  movimientoAEliminar: string | null = null;
  
  private subscription: Subscription = new Subscription();

  constructor(private finance: FinanceService) {}

  ngOnInit() {
    // Suscribirse a cambios
    this.subscription = this.finance.movimientos$.subscribe(movimientos => {
      this.movimientos = movimientos;
      this.aplicarFiltros();
      this.calcularEstadisticas();
      this.cargando = false;
    });
    
    // Timeout de seguridad
    setTimeout(() => {
      if (this.cargando) {
        this.cargando = false;
      }
    }, 2000);
  }

  ngOnDestroy() {
    this.subscription.unsubscribe();
  }

  aplicarFiltros() {
    let resultado = [...this.movimientos];
    
    // Filtrar por tipo
    if (this.filtroTipo) {
      resultado = resultado.filter(m => m.tipo === this.filtroTipo);
    }
    
    // Filtrar por categoría
    if (this.filtroCategoria) {
      resultado = resultado.filter(m => m.categoria === this.filtroCategoria);
    }
    
    // Filtrar por texto
    if (this.filtroTexto) {
      const texto = this.filtroTexto.toLowerCase();
      resultado = resultado.filter(m => 
        (m.descripcion?.toLowerCase().includes(texto) || false) || 
        m.categoria.toLowerCase().includes(texto)
      );
    }
    
    // Ordenar por fecha (más reciente primero)
    resultado.sort((a, b) => b.fecha.getTime() - a.fecha.getTime());
    
    this.movimientosFiltrados = resultado;
  }

  calcularEstadisticas() {
    this.totalIngresos = this.movimientosFiltrados
      .filter(m => m.tipo === 'ingreso')
      .reduce((sum, m) => sum + m.monto, 0);
    
    this.totalGastos = this.movimientosFiltrados
      .filter(m => m.tipo === 'gasto')
      .reduce((sum, m) => sum + m.monto, 0);
    
    this.balanceTotal = this.totalIngresos - this.totalGastos;
  }

  limpiarFiltros() {
    this.filtroTipo = '';
    this.filtroCategoria = '';
    this.filtroTexto = '';
    this.aplicarFiltros();
  }

  eliminarMovimiento(id: string) {
    if (this.movimientoAEliminar === id) {
      this.finance.eliminarMovimiento(id);
      this.movimientoAEliminar = null;
    } else {
      this.movimientoAEliminar = id;
    }
  }

  cancelarEliminar() {
    this.movimientoAEliminar = null;
  }

  getCategoriasUnicas(): string[] {
    const categorias = this.movimientos.map(m => m.categoria);
    return [...new Set(categorias)].sort();
  }

  getIconoTipo(tipo: 'ingreso' | 'gasto'): string {
    return tipo === 'ingreso' ? '💰' : '💸';
  }

  getColorTipo(tipo: 'ingreso' | 'gasto'): string {
    return tipo === 'ingreso' ? '#10B981' : '#EF4444';
  }
}