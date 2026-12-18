import {
  ArrowDownTrayIcon,
  ArrowPathIcon,
  ArrowRightOnRectangleIcon,
  ArrowsPointingInIcon,
  ArrowsPointingOutIcon,
  ArrowUpTrayIcon,
  BookOpenIcon,
  ChartBarIcon,
  CircleStackIcon,
  ClockIcon,
  DocumentTextIcon,
  ExclamationTriangleIcon,
  EyeIcon,
  EyeSlashIcon,
  FolderIcon,
  FunnelIcon,
  HandRaisedIcon,
  HomeIcon,
  ListBulletIcon,
  MagnifyingGlassIcon,
  PencilSquareIcon,
  PhotoIcon,
  RectangleStackIcon,
  ServerStackIcon,
  ShieldCheckIcon,
  TagIcon,
  UserIcon,
  UsersIcon,
  XMarkIcon,
} from '@heroicons/react/24/solid';

function crearIcono(Componente, tamanoPorDefecto = 18) {
  return function Icono({ size = tamanoPorDefecto, ...props }) {
    return (
      <Componente
        width={size}
        height={size}
        aria-hidden="true"
        focusable="false"
        {...props}
      />
    );
  };
}

export const IconoBuscar = crearIcono(MagnifyingGlassIcon, 18);
export const IconoInicio = crearIcono(HomeIcon, 18);
export const IconoSalir = crearIcono(ArrowRightOnRectangleIcon, 16);
export const IconoDocumento = crearIcono(DocumentTextIcon, 16);
export const IconoDescargar = crearIcono(ArrowDownTrayIcon, 15);
export const IconoCerrar = crearIcono(XMarkIcon, 16);
export const IconoUsuario = crearIcono(UserIcon, 16);
export const IconoFiltro = crearIcono(FunnelIcon, 16);
export const IconoLibro = crearIcono(BookOpenIcon, 22);
export const IconoHistorial = crearIcono(ClockIcon, 16);
export const IconoMano = crearIcono(HandRaisedIcon, 15);
export const IconoSubir = crearIcono(ArrowUpTrayIcon, 18);
export const IconoImagen = crearIcono(PhotoIcon, 32);
export const IconoCarpeta = crearIcono(FolderIcon, 18);
export const IconoCapas = crearIcono(RectangleStackIcon, 18);
export const IconoLista = crearIcono(ListBulletIcon, 18);
export const IconoEtiqueta = crearIcono(TagIcon, 18);
export const IconoPluma = crearIcono(PencilSquareIcon, 18);
export const IconoPersonas = crearIcono(UsersIcon, 18);
export const IconoAlerta = crearIcono(ExclamationTriangleIcon, 18);
export const IconoActualizar = crearIcono(ArrowPathIcon, 16);
export const IconoBaseDatos = crearIcono(CircleStackIcon, 18);
export const IconoServidor = crearIcono(ServerStackIcon, 18);
export const IconoGrafico = crearIcono(ChartBarIcon, 18);
export const IconoSeguridad = crearIcono(ShieldCheckIcon, 18);

export function IconoOjo({ size = 18, oculto = false, ...props }) {
  const Componente = oculto ? EyeSlashIcon : EyeIcon;
  return (
    <Componente
      width={size}
      height={size}
      aria-hidden="true"
      focusable="false"
      {...props}
    />
  );
}

export function IconoPantallaCompleta({ size = 16, activa = false, ...props }) {
  const Componente = activa ? ArrowsPointingInIcon : ArrowsPointingOutIcon;
  return (
    <Componente
      width={size}
      height={size}
      aria-hidden="true"
      focusable="false"
      {...props}
    />
  );
}
