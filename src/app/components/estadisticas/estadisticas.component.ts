import { Component, OnInit, OnDestroy, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { Subscription } from 'rxjs';
import { FinanceService, Movimiento } from '../../services/finance.service';

// Importamos Chart.js
import Chart from 'chart.js/auto';

@Component({
  selector: 'app-estadisticas',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './estadisticas.component.html',
  styleUrls: ['./estadisticas.component.css']
})
export class EstadisticasComponent implements OnInit, OnDestroy, AfterViewInit {
  // Datos
  movimientos: Movimiento[] = [];
  
  // Filtros
  rangoFechas: 'mes' | 'trimestre' | 'año' | 'todo' = 'mes';
  tipoGrafico: 'pastel' | 'barras' | 'lineas' = 'pastel';
  
  // Estadísticas
  categoriasGasto: { nombre: string; total: number; porcentaje: number; color: string }[] = [];
  categoriasIngreso: { nombre: string; total: number; porcentaje: number; color: string }[] = [];
  totalIngresos: number = 0;
  totalGastos: number = 0;
  balance: number = 0;
  
  // Gráficos
  private chartGastos: any = null;
  private chartIngresos: any = null;
  private chartComparativa: any = null;
  
  // UI States
  cargando: boolean = true;
  
  private subscription: Subscription = new Subscription();

  constructor(private finance: FinanceService) {}

  ngOnInit() {
    // Suscribirse a cambios
    this.subscription = this.finance.movimientos$.subscribe(movimientos => {
      this.movimientos = movimientos;
      this.calcularEstadisticas();
      this.cargando = false;
      
      // Esperar un poco para que se renderice el DOM
      setTimeout(() => {
        this.crearGraficos();
      }, 100);
    });
    
    // Timeout de seguridad
    setTimeout(() => {
      if (this.cargando) {
        this.cargando = false;
      }
    }, 2000);
  }

  ngAfterViewInit() {
    // Crear gráficos después de que la vista se inicialice
    setTimeout(() => {
      if (this.movimientos.length > 0) {
        this.crearGraficos();
      }
    }, 500);
  }

  ngOnDestroy() {
    this.subscription.unsubscribe();
    this.destruirGraficos();
  }

  // Método para calcular estadísticas
  calcularEstadisticas() {
    // Filtrar movimientos según el rango seleccionado
    const movimientosFiltrados = this.filtrarPorRango(this.movimientos);
    
    // Calcular totales
    this.totalIngresos = movimientosFiltrados
      .filter(m => m.tipo === 'ingreso')
      .reduce((sum, m) => sum + m.monto, 0);
    
    this.totalGastos = movimientosFiltrados
      .filter(m => m.tipo === 'gasto')
      .reduce((sum, m) => sum + m.monto, 0);
    
    this.balance = this.totalIngresos - this.totalGastos;
    
    // Calcular por categoría (gastos)
    const gastosPorCategoria = this.agruparPorCategoria(movimientosFiltrados, 'gasto');
    this.categoriasGasto = this.procesarCategorias(gastosPorCategoria, this.totalGastos);
    
    // Calcular por categoría (ingresos)
    const ingresosPorCategoria = this.agruparPorCategoria(movimientosFiltrados, 'ingreso');
    this.categoriasIngreso = this.procesarCategorias(ingresosPorCategoria, this.totalIngresos);
  }

  // Filtrar movimientos por rango de fechas
  private filtrarPorRango(movimientos: Movimiento[]): Movimiento[] {
    const ahora = new Date();
    let fechaLimite = new Date();
    
    switch (this.rangoFechas) {
      case 'mes':
        fechaLimite.setMonth(ahora.getMonth() - 1);
        break;
      case 'trimestre':
        fechaLimite.setMonth(ahora.getMonth() - 3);
        break;
      case 'año':
        fechaLimite.setFullYear(ahora.getFullYear() - 1);
        break;
      case 'todo':
        return movimientos; // Todos los movimientos
    }
    
    return movimientos.filter(m => m.fecha >= fechaLimite);
  }

  // Agrupar movimientos por categoría
  private agruparPorCategoria(movimientos: Movimiento[], tipo: 'ingreso' | 'gasto'): Map<string, number> {
    const mapa = new Map<string, number>();
    
    movimientos
      .filter(m => m.tipo === tipo)
      .forEach(m => {
        const actual = mapa.get(m.categoria) || 0;
        mapa.set(m.categoria, actual + m.monto);
      });
    
    return mapa;
  }

  // Procesar categorías para estadísticas
  private procesarCategorias(
    mapa: Map<string, number>, 
    total: number
  ): { nombre: string; total: number; porcentaje: number; color: string }[] {
    const colores = [
      '#EF4444', '#F59E0B', '#10B981', '#3B82F6', '#8B5CF6',
      '#EC4899', '#6366F1', '#14B8A6', '#F97316', '#84CC16',
      '#06B6D4', '#8B5CF6', '#EC4899', '#F43F5E', '#D946EF'
    ];
    
    const resultado = Array.from(mapa.entries())
      .map(([nombre, totalCategoria], index) => ({
        nombre,
        total: totalCategoria,
        porcentaje: total > 0 ? (totalCategoria / total) * 100 : 0,
        color: colores[index % colores.length]
      }))
      .sort((a, b) => b.total - a.total); // Ordenar de mayor a menor
    
    return resultado;
  }

  // Crear gráficos
  private crearGraficos() {
    this.destruirGraficos();
    
    // Solo crear gráficos si hay datos
    if (this.categoriasGasto.length > 0) {
      this.crearGraficoGastos();
    }
    
    if (this.categoriasIngreso.length > 0) {
      this.crearGraficoIngresos();
    }
    
    this.crearGraficoComparativa();
  }

  private crearGraficoGastos() {
    const canvas = document.getElementById('graficoGastos') as HTMLCanvasElement;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    const datos = this.categoriasGasto;
    
    this.chartGastos = new Chart(ctx, {
      type: this.tipoGrafico === 'pastel' ? 'pie' : this.tipoGrafico === 'barras' ? 'bar' : 'line',
      data: {
        labels: datos.map(d => d.nombre),
        datasets: [{
          label: 'Gastos por categoría',
          data: datos.map(d => d.total),
          backgroundColor: datos.map(d => d.color + '80'),
          borderColor: datos.map(d => d.color),
          borderWidth: 2,
          borderRadius: 8
        }]
      },
      options: {
        responsive: true,
        plugins: {
          legend: {
            position: 'right',
            labels: {
              padding: 20,
              usePointStyle: true
            }
          },
          tooltip: {
            callbacks: {
              label: (context) => {
                const dato = datos[context.dataIndex];
                return `${dato.nombre}: ${dato.total.toFixed(2)}€ (${dato.porcentaje.toFixed(1)}%)`;
              }
            }
          }
        }
      }
    });
  }

  private crearGraficoIngresos() {
    const canvas = document.getElementById('graficoIngresos') as HTMLCanvasElement;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    const datos = this.categoriasIngreso;
    
    this.chartIngresos = new Chart(ctx, {
      type: this.tipoGrafico === 'pastel' ? 'pie' : this.tipoGrafico === 'barras' ? 'bar' : 'line',
      data: {
        labels: datos.map(d => d.nombre),
        datasets: [{
          label: 'Ingresos por categoría',
          data: datos.map(d => d.total),
          backgroundColor: datos.map(d => d.color + '80'),
          borderColor: datos.map(d => d.color),
          borderWidth: 2,
          borderRadius: 8
        }]
      },
      options: {
        responsive: true,
        plugins: {
          legend: {
            position: 'right',
            labels: {
              padding: 20,
              usePointStyle: true
            }
          },
          tooltip: {
            callbacks: {
              label: (context) => {
                const dato = datos[context.dataIndex];
                return `${dato.nombre}: ${dato.total.toFixed(2)}€ (${dato.porcentaje.toFixed(1)}%)`;
              }
            }
          }
        }
      }
    });
  }

  private crearGraficoComparativa() {
    const canvas = document.getElementById('graficoComparativa') as HTMLCanvasElement;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    // Datos mensuales para comparativa
    const meses = this.obtenerDatosMensuales();
    
    this.chartComparativa = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: meses.map(m => m.mes),
        datasets: [
          {
            label: 'Ingresos',
            data: meses.map(m => m.ingresos),
            backgroundColor: '#10B98180',
            borderColor: '#10B981',
            borderWidth: 2,
            borderRadius: 6
          },
          {
            label: 'Gastos',
            data: meses.map(m => m.gastos),
            backgroundColor: '#EF444480',
            borderColor: '#EF4444',
            borderWidth: 2,
            borderRadius: 6
          }
        ]
      },
      options: {
        responsive: true,
        plugins: {
          legend: {
            position: 'top',
          }
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: {
              callback: (value) => `${value}€`
            }
          }
        }
      }
    });
  }

  private obtenerDatosMensuales(): { mes: string; ingresos: number; gastos: number }[] {
    const meses: { [key: string]: { ingresos: number; gastos: number } } = {};
    
    this.movimientos.forEach(movimiento => {
      const mesKey = movimiento.fecha.toLocaleString('es-ES', { 
        month: 'short', 
        year: '2-digit' 
      }).toUpperCase();
      
      if (!meses[mesKey]) {
        meses[mesKey] = { ingresos: 0, gastos: 0 };
      }
      
      if (movimiento.tipo === 'ingreso') {
        meses[mesKey].ingresos += movimiento.monto;
      } else {
        meses[mesKey].gastos += movimiento.monto;
      }
    });
    
    // Convertir a array y ordenar por fecha
    return Object.entries(meses)
      .map(([mes, datos]) => ({ mes, ...datos }))
      .sort((a, b) => {
        // Ordenar cronológicamente
        const fechaA = new Date('01 ' + a.mes);
        const fechaB = new Date('01 ' + b.mes);
        return fechaA.getTime() - fechaB.getTime();
      })
      .slice(-6); // Últimos 6 meses
  }

  private destruirGraficos() {
    if (this.chartGastos) {
      this.chartGastos.destroy();
      this.chartGastos = null;
    }
    
    if (this.chartIngresos) {
      this.chartIngresos.destroy();
      this.chartIngresos = null;
    }
    
    if (this.chartComparativa) {
      this.chartComparativa.destroy();
      this.chartComparativa = null;
    }
  }

  // Métodos públicos para UI
  cambiarRango(rango: 'mes' | 'trimestre' | 'año' | 'todo') {
    this.rangoFechas = rango;
    this.calcularEstadisticas();
    setTimeout(() => this.crearGraficos(), 100);
  }

  cambiarTipoGrafico(tipo: 'pastel' | 'barras' | 'lineas') {
    this.tipoGrafico = tipo;
    setTimeout(() => this.crearGraficos(), 100);
  }

  exportarGrafico(tipo: 'gastos' | 'ingresos' | 'comparativa') {
    let chart: any = null;
    let nombre = '';
    
    switch (tipo) {
      case 'gastos':
        chart = this.chartGastos;
        nombre = 'grafico_gastos';
        break;
      case 'ingresos':
        chart = this.chartIngresos;
        nombre = 'grafico_ingresos';
        break;
      case 'comparativa':
        chart = this.chartComparativa;
        nombre = 'grafico_comparativa';
        break;
    }
    
    if (chart) {
      const link = document.createElement('a');
      link.download = `${nombre}_${new Date().toISOString().split('T')[0]}.png`;
      link.href = chart.toBase64Image();
      link.click();
    }
  }

  getTopCategoriasGasto(limite: number = 3) {
    return this.categoriasGasto.slice(0, limite);
  }

  getTopCategoriasIngreso(limite: number = 3) {
    return this.categoriasIngreso.slice(0, limite);
  }

  getPorcentajeGasto(categoria: string): number {
    const cat = this.categoriasGasto.find(c => c.nombre === categoria);
    return cat ? cat.porcentaje : 0;
  }

  getPorcentajeIngreso(categoria: string): number {
    const cat = this.categoriasIngreso.find(c => c.nombre === categoria);
    return cat ? cat.porcentaje : 0;
  }
}