import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { FinanceService, Categoria } from '../../services/finance.service';

@Component({
  selector: 'app-agregar',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './agregar.component.html',
  styleUrls: ['./agregar.component.css']
})
export class AgregarComponent implements OnInit {
  tipo: 'ingreso' | 'gasto' = 'gasto';
  monto: number | null = null;
  categoriaId: string = '';
  descripcion: string = '';
  fecha: string = this.getFechaHoy();
  
  categoriasFiltradas: Categoria[] = [];
  categoriasIngreso: Categoria[] = [];
  categoriasGasto: Categoria[] = [];
  
  mensajeExito: string = '';
  mostrarExito: boolean = false;
  cargando: boolean = false;

  constructor(
    private finance: FinanceService,
    private router: Router
  ) {}

  ngOnInit() {
    this.categoriasIngreso = this.finance.getCategoriasPorTipo('ingreso');
    this.categoriasGasto = this.finance.getCategoriasPorTipo('gasto');
    this.filtrarCategorias();
  }

  private getFechaHoy(): string {
    const now = new Date();
    return now.toISOString().split('T')[0];
  }

  cambiarTipo() {
    this.tipo = this.tipo === 'ingreso' ? 'gasto' : 'ingreso';
    this.filtrarCategorias();
    this.categoriaId = ''; // Resetear categoría al cambiar tipo
  }

  filtrarCategorias() {
    this.categoriasFiltradas = this.tipo === 'ingreso' 
      ? this.categoriasIngreso 
      : this.categoriasGasto;
    
    // Seleccionar primera categoría por defecto
    if (this.categoriasFiltradas.length > 0 && !this.categoriaId) {
      this.categoriaId = this.categoriasFiltradas[0].id;
    }
  }

  getCategoriaSeleccionada(): Categoria | undefined {
    return this.finance.getCategoriaById(this.categoriaId);
  }

  onSubmit() {
    if (!this.validarFormulario()) return;
    
    this.cargando = true;
    
    try {
      const movimiento = this.finance.addMovimiento({
        fecha: new Date(this.fecha),
        tipo: this.tipo,
        monto: this.monto!,
        categoria: this.getCategoriaSeleccionada()?.nombre || this.categoriaId,
        descripcion: this.descripcion
      });

      this.mostrarMensajeExito();
      this.resetearFormulario();
      
      // Redirigir después de 2 segundos
      setTimeout(() => {
        this.router.navigate(['/historial']);
      }, 2000);
      
    } catch (error) {
      console.error('Error al agregar movimiento:', error);
    } finally {
      this.cargando = false;
    }
  }

  validarFormulario(): boolean {
    if (!this.monto || this.monto <= 0) {
      alert('Por favor, ingresa un monto válido mayor a 0');
      return false;
    }
    
    if (!this.categoriaId) {
      alert('Por favor, selecciona una categoría');
      return false;
    }
    
    return true;
  }

  mostrarMensajeExito() {
    const categoria = this.getCategoriaSeleccionada();
    this.mensajeExito = `✅ ${this.tipo === 'ingreso' ? 'Ingreso' : 'Gasto'} registrado exitosamente: ${categoria?.icono} ${categoria?.nombre} - ${this.monto}€`;
    this.mostrarExito = true;
    
    setTimeout(() => {
      this.mostrarExito = false;
    }, 3000);
  }

  resetearFormulario() {
    this.monto = null;
    this.descripcion = '';
    this.fecha = this.getFechaHoy();
  }

  getTituloSeccion(): string {
    return this.tipo === 'ingreso' 
      ? '📥 Registrar Nuevo Ingreso' 
      : '📤 Registrar Nuevo Gasto';
  }

  getTextoBoton(): string {
    return this.tipo === 'ingreso' 
      ? '💾 Registrar Ingreso' 
      : '💾 Registrar Gasto';
  }
}