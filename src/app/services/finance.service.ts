import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

export interface Movimiento {
  id: string;
  fecha: Date;
  tipo: 'ingreso' | 'gasto';
  monto: number;
  categoria: string;
  descripcion: string;
}

export interface Categoria {
  id: string;
  nombre: string;
  tipo: 'ingreso' | 'gasto';
  icono: string;
  color: string;
}

@Injectable({
  providedIn: 'root'
})
export class FinanceService {
  private movimientos: Movimiento[] = [];
  private storageKey = 'mi_control_gastos_movimientos';
  private movimientosSubject = new BehaviorSubject<Movimiento[]>([]);
  movimientos$ = this.movimientosSubject.asObservable();
  
  // Categorías predefinidas
  readonly categorias: Categoria[] = [
    // Ingresos
    { id: 'salario', nombre: 'Salario', tipo: 'ingreso', icono: '💰', color: '#10B981' },
    { id: 'freelance', nombre: 'Freelance', tipo: 'ingreso', icono: '💻', color: '#3B82F6' },
    { id: 'inversiones', nombre: 'Inversiones', tipo: 'ingreso', icono: '📈', color: '#8B5CF6' },
    { id: 'regalo', nombre: 'Regalo', tipo: 'ingreso', icono: '🎁', color: '#F59E0B' },
    { id: 'otros-ingresos', nombre: 'Otros ingresos', tipo: 'ingreso', icono: '📥', color: '#6B7280' },
    
    // Gastos
    { id: 'alimentacion', nombre: 'Alimentación', tipo: 'gasto', icono: '🍔', color: '#EF4444' },
    { id: 'transporte', nombre: 'Transporte', tipo: 'gasto', icono: '🚗', color: '#F59E0B' },
    { id: 'vivienda', nombre: 'Vivienda', tipo: 'gasto', icono: '🏠', color: '#8B5CF6' },
    { id: 'entretenimiento', nombre: 'Entretenimiento', tipo: 'gasto', icono: '🎬', color: '#EC4899' },
    { id: 'salud', nombre: 'Salud', tipo: 'gasto', icono: '🏥', color: '#10B981' },
    { id: 'educacion', nombre: 'Educación', tipo: 'gasto', icono: '📚', color: '#3B82F6' },
    { id: 'ropa', nombre: 'Ropa', tipo: 'gasto', icono: '👕', color: '#F97316' },
    { id: 'otros-gastos', nombre: 'Otros gastos', tipo: 'gasto', icono: '📤', color: '#6B7280' }
  ];

  constructor() {
    this.cargarDatos();
  }

  private cargarDatos(): void {
    const datos = localStorage.getItem(this.storageKey);
    if (datos) {
      try {
        const movimientosGuardados = JSON.parse(datos);
        this.movimientos = movimientosGuardados.map((m: any) => ({
          ...m,
          fecha: new Date(m.fecha)
        }));
        this.notificarCambios(); // IMPORTANTE: Notificar después de cargar
      } catch (e) {
        console.error('Error al cargar datos:', e);
        this.movimientos = [];
        this.notificarCambios();
      }
    } else {
      this.notificarCambios();
    }
  }

  private guardarDatos(): void {
    localStorage.setItem(this.storageKey, JSON.stringify(this.movimientos));
  }

  private notificarCambios(): void {
    this.movimientosSubject.next([...this.movimientos]);
  }

  addMovimiento(movimientoData: Omit<Movimiento, 'id'>): Movimiento {
    const nuevoMovimiento: Movimiento = {
      ...movimientoData,
      id: this.generarId()
    };
    
    this.movimientos.push(nuevoMovimiento);
    this.movimientos.sort((a, b) => b.fecha.getTime() - a.fecha.getTime());
    this.guardarDatos();
    this.notificarCambios(); // IMPORTANTE: Notificar después de agregar
    return nuevoMovimiento;
  }

  getMovimientos(): Movimiento[] {
    return [...this.movimientos];
  }

  getMovimientosPorTipo(tipo: 'ingreso' | 'gasto'): Movimiento[] {
    return this.movimientos.filter(m => m.tipo === tipo);
  }

  getResumen(): { ingresos: number, gastos: number } {
    const resumen = { ingresos: 0, gastos: 0 };
    
    this.movimientos.forEach(m => {
      if (m.tipo === 'ingreso') {
        resumen.ingresos += m.monto;
      } else {
        resumen.gastos += m.monto;
      }
    });
    
    return resumen;
  }

  getCategoriasPorTipo(tipo: 'ingreso' | 'gasto'): Categoria[] {
    return this.categorias.filter(c => c.tipo === tipo);
  }

  getCategoriaById(id: string): Categoria | undefined {
    return this.categorias.find(c => c.id === id);
  }

  eliminarMovimiento(id: string): boolean {
    const index = this.movimientos.findIndex(m => m.id === id);
    if (index !== -1) {
      this.movimientos.splice(index, 1);
      this.guardarDatos();
      this.notificarCambios(); // IMPORTANTE: Notificar después de eliminar
      return true;
    }
    return false;
  }

  private generarId(): string {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  }
}