import { Component, inject, Input, OnInit } from '@angular/core';
import { Location } from '@angular/common';
import { DateAdapter, MAT_DATE_LOCALE, provideNativeDateAdapter } from '@angular/material/core';
import { SHARED_IMPORTS } from '../../shared/shared.imports';
import { MaestrosService } from '../../services/maestros-service';
import { AuthService } from '../../services/auth-service';
import { NotificationService } from '../../services/tools/notification-service';
import { mensajeError } from '../../shared/mensaje-error';
import { AdaptadorFechaEs, FORMATOS_FECHA_ES } from '../../shared/adaptador-fecha-es';
import { formatearFecha, soloLetras } from '../../shared/utils-formulario';
import { DatosEnvioMaestro, ErroresFormulario, RegistroMaestro } from '../../interfaces/usuarios.interfaces';

@Component({
  selector: 'app-registro-maestros',
  imports: [...SHARED_IMPORTS],
  providers: [
    provideNativeDateAdapter(FORMATOS_FECHA_ES),
    { provide: DateAdapter, useClass: AdaptadorFechaEs },
    { provide: MAT_DATE_LOCALE, useValue: 'es-MX' },
  ],
  templateUrl: './registro-maestros.html',
  styleUrl: './registro-maestros.scss',
})
export class RegistroMaestros implements OnInit {
  @Input() rol: string = '';
  // Modo edición: el formulario se llena con los datos del maestro con id "idUser"
  @Input() editar: boolean = false;
  @Input() idUser: number = 0;

  private location = inject(Location);
  private maestrosService = inject(MaestrosService);
  private authService = inject(AuthService);
  private notificationService = inject(NotificationService);

  public maestro: RegistroMaestro = this.maestrosService.esquemaMaestro();
  public errors: ErroresFormulario = {};
  // Evita envíos duplicados y deshabilita el formulario mientras se cargan los datos
  public enviando: boolean = false;
  public cargando: boolean = false;

  // Variables para el campo de contraseña
  public hide_1: boolean = false;
  public hide_2: boolean = false;
  public inputType_1: string = 'password';
  public inputType_2: string = 'password';

  // La fecha de nacimiento no puede ser futura
  public maxDate: Date = new Date();

  public areas_investigacion: string[] = [
    'Desarrollo Web',
    'Programación',
    'Bases de datos',
    'Redes',
    'Matemáticas'
  ];

  public materias: string[] = [
    'Aplicaciones Web',
    'Programación 1',
    'Bases de datos',
    'Tecnologías Web',
    'Minería de datos',
    'Desarrollo móvil',
    'Estructuras de datos',
    'Administración de redes',
    'Ingeniería de Software',
    'Administración de S.O.'
  ];

  ngOnInit(): void {
    this.maestro.rol = this.rol || 'maestro';

    if (this.editar) {
      this.cargarMaestro();
    }
  }

  public regresar(): void {
    this.location.back();
  }

  public showPassword(): void {
    this.inputType_1 = this.hide_1 ? 'password' : 'text';
    this.hide_1 = !this.hide_1;
  }

  public showPwdConfirmar(): void {
    this.inputType_2 = this.hide_2 ? 'password' : 'text';
    this.hide_2 = !this.hide_2;
  }

  public registrar(): void {
    this.errors = this.maestrosService.validarMaestro(this.maestro, false);

    if (Object.keys(this.errors).length > 0) {
      return;
    }

    this.enviando = true;
    this.maestrosService.registrarMaestro(this.datosEnvio()).subscribe({
      next: () => {
        this.enviando = false;
        this.notificationService.success('Maestro registrado correctamente');
        this.regresar();
      },
      error: (error) => {
        this.enviando = false;
        this.notificationService.error(mensajeError(error, 'Error al registrar el maestro'));
      }
    });
  }

  public actualizar(): void {
    this.errors = this.maestrosService.validarMaestro(this.maestro, true);

    if (Object.keys(this.errors).length > 0) {
      return;
    }

    this.enviando = true;
    this.maestrosService.actualizarMaestro(this.datosEnvio()).subscribe({
      next: () => {
        this.enviando = false;
        // Si el maestro editó su propio perfil, se refresca el nombre mostrado en la sesión
        if (this.maestro.email === this.authService.getUserEmail()) {
          this.authService.actualizarNombreSesion(this.maestro.first_name, this.maestro.last_name);
        }
        this.notificationService.success('Maestro actualizado correctamente');
        this.regresar();
      },
      error: (error) => {
        this.enviando = false;
        this.notificationService.error(mensajeError(error, 'Error al actualizar el maestro'));
      }
    });
  }

  // Agrega o quita una materia de la lista seleccionada
  public checkboxChange(event: { checked: boolean }, materia: string): void {
    if (event.checked) {
      this.maestro.materias_array.push(materia);
    } else {
      this.maestro.materias_array = this.maestro.materias_array.filter((m: string) => m !== materia);
    }
  }

  public revisarSeleccion(materia: string): boolean {
    return this.maestro.materias_array?.includes(materia) ?? false;
  }

  public soloLetras = soloLetras;

  // Obtiene los datos del maestro por su id y los muestra en el formulario
  private cargarMaestro(): void {
    this.cargando = true;
    this.maestrosService.obtenerMaestroPorID(this.idUser).subscribe({
      next: (response) => {
        this.cargando = false;

        const idSesion = Number(this.authService.getUserId());
        const emailSesion = (this.authService.getUserEmail() || '').toLowerCase();
        const emailRespuesta = (response.user?.email ?? '').toLowerCase();
        const esPropio =
          (emailSesion !== '' && emailRespuesta === emailSesion) ||
          (idSesion > 0 && (response.user?.id === idSesion || response.id === idSesion));

        // Un maestro solo puede editar su propio registro; el backend debe validarlo también
        if (this.authService.isTeacher() && !esPropio) {
          this.notificationService.error('No tienes permisos para editar este maestro');
          this.regresar();
          return;
        }

        this.maestro = this.maestrosService.maestroAFormulario(response);
      },
      error: (error) => {
        this.cargando = false;
        this.notificationService.error(mensajeError(error, 'No se pudieron obtener los datos del maestro'));
        this.regresar();
      }
    });
  }

  // El backend espera la fecha como YYYY-MM-DD; la validación garantiza que no es nula
  private datosEnvio(): DatosEnvioMaestro {
    return {
      ...this.maestro,
      rol: this.rol || 'maestro',
      fecha_nacimiento: formatearFecha(this.maestro.fecha_nacimiento as Date),
    };
  }
}
