export class AlmacenamientoSesionError extends Error {
  constructor(mensaje = 'No pudimos acceder al almacenamiento de la sesión.') {
    super(mensaje);
    this.name = 'AlmacenamientoSesionError';
  }
}

export class RutDuplicadoError extends Error {
  constructor() { super('Ese RUT ya está asociado a otra cuenta.'); this.name = 'RutDuplicadoError'; }
}

export class MigracionError extends AlmacenamientoSesionError {
  constructor() {
    super('No pudimos importar los datos anteriores. Se conservaron los originales para revisarlos.');
    this.name = 'MigracionError';
  }
}
