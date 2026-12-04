import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { ValidatorService } from './tools/validator-service';
import { ErrorsService } from './tools/errors-service';
import { DatosEnvioMaestro, ErroresFormulario, MaestroApi, RegistroMaestro } from '../interfaces/usuarios.interfaces';
import { parsearFecha } from '../shared/utils-formulario';
import { environment } from '../../environments/environment';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class MaestrosService {

  private http = inject(HttpClient);
  private validatorService = inject(ValidatorService);
  private errorService = inject(ErrorsService);

  // Modelo vacío del formulario de registro
  public esquemaMaestro(): RegistroMaestro {
    return {
      rol: '',
      id_trabajador: '',
      first_name: '',
      last_name: '',
      email: '',
      password: '',
      confirmar_password: '',
      fecha_nacimiento: null,
      telefono: '',
      rfc: '',
      cubiculo: '',
      area_investigacion: '',
      materias_array: []
    };
  }

  //Validación para el formulario
  public validarMaestro(data: RegistroMaestro, editar: boolean): ErroresFormulario {
    const error: ErroresFormulario = {};

    if(!this.validatorService.required(data["id_trabajador"])){
      error["id_trabajador"] = this.errorService.required;
    }

    if(!this.validatorService.required(data["first_name"])){
      error["first_name"] = this.errorService.required;
    }

    if(!this.validatorService.required(data["last_name"])){
      error["last_name"] = this.errorService.required;
    }

    if(!this.validatorService.required(data["email"])){
      error["email"] = this.errorService.required;
    }else if(!this.validatorService.max(data["email"], 40)){
      error["email"] = this.errorService.max(40);
    }else if (!this.validatorService.email(data['email'])) {
      error['email'] = this.errorService.email;
    }

    if(!editar){
      if(!this.validatorService.required(data["password"])){
        error["password"] = this.errorService.required;
      }

      if(!this.validatorService.required(data["confirmar_password"])){
        error["confirmar_password"] = this.errorService.required;
      }else if(data["password"] !== data["confirmar_password"]){
        error["confirmar_password"] = "Las contraseñas no coinciden";
      }
    }

    if(!this.validatorService.required(data["fecha_nacimiento"])){
      error["fecha_nacimiento"] = this.errorService.required;
    }

    if(!this.validatorService.required(data["rfc"])){
      error["rfc"] = this.errorService.required;
    }else if(!this.validatorService.min(data["rfc"], 12)){
      error["rfc"] = this.errorService.min(12);
    }else if(!this.validatorService.max(data["rfc"], 13)){
      error["rfc"] = this.errorService.max(13);
    }

    if(!this.validatorService.required(data["telefono"])){
      error["telefono"] = this.errorService.required;
    }

    if(!this.validatorService.required(data["cubiculo"])){
      error["cubiculo"] = this.errorService.required;
    }

    if(!this.validatorService.required(data["area_investigacion"])){
      error["area_investigacion"] = this.errorService.required;
    }

    if(!Array.isArray(data["materias_array"]) || data["materias_array"].length === 0){
      error["materias_array"] = "Debes seleccionar materias para poder registrarte";
    }
    //Return arreglo
    return error;
  }

  // El backend recibe la fecha de nacimiento como texto (YYYY-MM-DD) y no como Date
  public registrarMaestro(data: DatosEnvioMaestro): Observable<unknown> {
    return this.http.post<unknown>(`${environment.url_api}/maestros/`, data);
  }

  // Método para obtener la lista de maestros desde la base de datos
  public obtenerListaMaestros(): Observable<MaestroApi[]> {
    // Llamada al endpoint de la API directamente en el return para obtener la lista de maestros
    return this.http.get<MaestroApi[]>(`${environment.url_api}/lista-maestros/`);
  }

  // Obtiene un maestro por el id de su registro (GET /maestros/?id=)
  public obtenerMaestroPorID(id: number): Observable<MaestroApi> {
    return this.http.get<MaestroApi>(`${environment.url_api}/maestros/`, { params: { id } });
  }

  // Convierte la respuesta del backend (datos del usuario anidados en "user") al modelo del formulario
  public maestroAFormulario(maestro: MaestroApi): RegistroMaestro {
    const rawMaestro = maestro as MaestroApi & { materias_json?: unknown; materias_array?: unknown };
    const materiasJson = this.parsearMaterias(rawMaestro.materias_json);
    const materias = materiasJson.length > 0 ? materiasJson : this.parsearMaterias(rawMaestro.materias_array);
    return {
      id: maestro.id,
      rol: 'maestro',
      id_trabajador: maestro.id_trabajador,
      first_name: maestro.user.first_name,
      last_name: maestro.user.last_name,
      email: maestro.user.email,
      password: '',
      confirmar_password: '',
      fecha_nacimiento: parsearFecha(maestro.fecha_nacimiento),
      telefono: maestro.telefono,
      rfc: maestro.rfc,
      cubiculo: maestro.cubiculo,
      area_investigacion: maestro.area_investigacion,
      materias_array: materias
    };
  }

  private parsearMaterias(raw: unknown): string[] {
    if (Array.isArray(raw)) {
      return raw.filter((m): m is string => typeof m === 'string');
    }
    if (typeof raw === 'string' && raw.trim()) {
      try {
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed.filter((m): m is string => typeof m === 'string') : [];
      } catch {
        return [];
      }
    }
    return [];
  }

  // Actualiza un maestro (PUT /maestros/); el id del registro viaja en el cuerpo y la contraseña no se modifica
  public actualizarMaestro(data: DatosEnvioMaestro): Observable<unknown> {
    const { password, confirmar_password, ...datos } = data;
    return this.http.put<unknown>(`${environment.url_api}/maestros/`, datos);
  }

  // Elimina por completo al maestro (DELETE /maestros/?id=)
  public eliminarMaestro(id: number): Observable<unknown> {
    return this.http.delete<unknown>(`${environment.url_api}/maestros/`, { params: { id } });
  }
}
