import { Component, inject, OnInit, ViewChild } from '@angular/core';
import { MatPaginator } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';
import { MatTableDataSource } from '@angular/material/table';
import { Router } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { finalize } from 'rxjs';
import { SHARED_IMPORTS } from '../../shared/shared.imports';
import { PageHeader } from '../../partials/page-header/page-header';
import { AuthService } from '../../services/auth-service';
import { AlumnosService } from '../../services/alumnos-service';
import { NotificationService } from '../../services/tools/notification-service';
import { AlumnoApi } from '../../interfaces/usuarios.interfaces';
import { DatosModalEliminar, EliminarUsuarioModal } from '../../modals/eliminar-usuario-modal/eliminar-usuario-modal';

@Component({
  selector: 'app-alumnos-screen',
  imports: [...SHARED_IMPORTS, PageHeader],
  templateUrl: './alumnos-screen.html',
  styleUrl: './alumnos-screen.scss',
})
export class AlumnosScreen implements OnInit {
  private authService = inject(AuthService);
  private alumnosService = inject(AlumnosService);
  private notificationService = inject(NotificationService);
  private router = inject(Router);
  private dialog = inject(MatDialog);

  public name_user: string = '';
  public rol: string = '';
  public idUsuarioLogueado: number = Number(this.authService.getUserId());
  public emailUsuarioLogueado: string = (this.authService.getUserEmail() || '').toLowerCase();
  public cargando: boolean = false;

  public displayedColumns: string[] = [
    'id',
    'matricula',
    'nombre',
    'apellidos',
    'email',
    'fecha_nacimiento',
    'curp',
    'rfc',
    'edad',
    'telefono',
    'ocupacion'
  ];

  public dataSource = new MatTableDataSource<AlumnoApi>([]);

  // La tabla está dentro de un @if, por eso el paginador se asigna cuando aparece en la vista
  @ViewChild(MatPaginator) set paginator(paginator: MatPaginator | undefined) {
    if (paginator) {
      this.dataSource.paginator = paginator;
    }
  }

  @ViewChild(MatSort) set sort(sort: MatSort | undefined) {
    if (sort) {
      this.dataSource.sort = sort;
    }
  }

  ngOnInit(): void {
    this.name_user = this.authService.getUserCompleteName();
    this.rol = this.authService.getUserRole();
    this.idUsuarioLogueado = Number(this.authService.getUserId());
    this.emailUsuarioLogueado = (this.authService.getUserEmail() || '').toLowerCase();
    if ((this.rol === 'administrador' || this.rol === 'alumno') && !this.displayedColumns.includes('acciones')) {
      this.displayedColumns = [...this.displayedColumns, 'acciones'];
    }
    this.configurarTabla();
    this.obtenerAlumnos();
  }

  private configurarTabla(): void {
    this.dataSource.sortingDataAccessor = (item: AlumnoApi, property: string) => {
      switch (property) {
        case 'id':
          return item.id;
        case 'nombre':
          return (item.user?.first_name ?? '').trim().toLowerCase();
        case 'apellidos':
          return (item.user?.last_name ?? '').trim().toLowerCase();
        default:
          return '';
      }
    };

    this.dataSource.filterPredicate = (data: AlumnoApi, filter: string): boolean => {
      const nombreCompleto = `${data.user?.first_name ?? ''} ${data.user?.last_name ?? ''}`
        .trim()
        .replace(/\s+/g, ' ')
        .toLowerCase();
      const filtroNormalizado = filter.trim().replace(/\s+/g, ' ').toLowerCase();
      return nombreCompleto.includes(filtroNormalizado);
    };
  }

  public obtenerAlumnos(): void {
    this.cargando = true;
    this.alumnosService.obtenerListaAlumnos().subscribe({
      next: (response) => {
        this.dataSource.data = response;
        this.cargando = false;
      },
      error: () => {
        this.cargando = false;
        this.notificationService.error('No se pudo obtener la lista de alumnos');
      }
    });
  }

  public applyFilter(event: Event): void {
    const valor = (event.target as HTMLInputElement).value;
    this.dataSource.filter = valor.trim().replace(/\s+/g, ' ').toLowerCase();

    if (this.dataSource.paginator) {
      this.dataSource.paginator.firstPage();
    }
  }

  public esMiRegistro(element: any): boolean {
    const idUsuario = Number(element?.user?.id ?? element?.user_id);
    const emailUsuario = (element?.user?.email ?? element?.email ?? '').toLowerCase();
    const coincideId = this.idUsuarioLogueado > 0 && idUsuario === this.idUsuarioLogueado;
    const coincideEmail = this.emailUsuarioLogueado !== '' && emailUsuario === this.emailUsuarioLogueado;
    return coincideId || coincideEmail;
  }

  public goEditar(idAlumno: number): void {
    if (this.rol === 'administrador' || this.rol === 'alumno') {
      this.router.navigate(['registro-usuarios', 'alumno', idAlumno]);
    } else {
      this.notificationService.error('No tienes permisos para editar este alumno');
    }
  }

  // Abre el modal de confirmación; el modal es quien borra al alumno (DELETE)
  public delete(idAlumno: number, idUsuario: number, nombre: string): void {
    const esPropioRegistro =
      this.esMiRegistro({ id: idAlumno, user: { id: idUsuario } }) ||
      (this.idUsuarioLogueado > 0 && idAlumno === this.idUsuarioLogueado);

    // El administrador puede eliminar a cualquier alumno; un alumno solo su propio registro
    if (this.rol !== 'administrador' && !(this.rol === 'alumno' && esPropioRegistro)) {
      this.notificationService.error('No tienes permisos para eliminar este alumno');
      return;
    }

    this.dialog.open<EliminarUsuarioModal, DatosModalEliminar, boolean>(EliminarUsuarioModal, {
      data: { id: idAlumno, rol: 'alumno', nombre },
      panelClass: 'modal-eliminar',
      width: '420px',
      maxWidth: '92vw',
      autoFocus: 'dialog',
    }).afterClosed().subscribe((eliminado) => {
      if (!eliminado) {
        return;
      }

      // Si el alumno eliminó su propia cuenta, su sesión ya no es válida
      if (esPropioRegistro) {
        this.authService.destroyUser();
        this.notificationService.success('Tu cuenta fue eliminada correctamente');
        this.router.navigate(['/login']);
        return;
      }

      this.notificationService.success('Alumno eliminado correctamente');
      this.obtenerAlumnos();
    });
  }
}
