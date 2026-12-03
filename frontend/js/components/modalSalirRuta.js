export function crearModalSalirRuta() {
  return `
    <dialog class="modal-salir-ruta" aria-labelledby="modalSalirTitulo" aria-describedby="modalSalirDescripcion">
      <div class="modal-salir-ruta__cabecera">
        <span class="modal-salir-ruta__icono" aria-hidden="true">⇢</span>
        <button class="modal-salir-ruta__cerrar" type="button" data-modal-accion="cerrar" aria-label="Cerrar">×</button>
      </div>
      <h2 id="modalSalirTitulo">¿Salir de la ruta?</h2>
      <p id="modalSalirDescripcion">Tu avance se guarda automáticamente.</p>
      <div class="modal-salir-ruta__acciones">
        <button class="btn btn--sm" type="button" data-modal-accion="continuar">Seguir en la ruta</button>
        <button class="btn btn--sm btn--ghost" type="button" data-modal-accion="guardar">Salir y guardar mi avance</button>
      </div>
    </dialog>
  `
}
