import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Image,
  Modal,
  Linking,
  Platform,
  SafeAreaView,
  StatusBar,
  Alert
} from 'react-native';

// En emulador Android 10.0.2.2 apunta al localhost de la PC
const API_URL = Platform.OS === 'android' ? 'http://10.0.2.2:3000/api' : 'http://localhost:3000/api';

export default function App() {
  const [usuario, setUsuario] = useState({
    idUsuario: 1,
    nombre: 'Sofía Rodríguez',
    email: 'usuario@meriendaya.com',
    tipoUsuario: 'usuario'
  });

  const [negocios, setNegocios] = useState([]);
  const [favoritos, setFavoritos] = useState([]);
  const [negocioSeleccionado, setNegocioSeleccionado] = useState(null);
  const [tabActiva, setTabActiva] = useState('mapa'); // 'mapa' | 'filtros' | 'login' | 'admin'

  // Filtros principales de Merienda Ya
  const [busqueda, setBusqueda] = useState('');
  const [rangoPrecio, setRangoPrecio] = useState('Todos');
  const [tipo, setTipo] = useState('Todos');
  const [tipoComida, setTipoComida] = useState('Todos');
  const [vista, setVista] = useState('Todas');
  const [espacio, setEspacio] = useState('Todos');
  const [tieneWifi, setTieneWifi] = useState(false);
  const [zonaNinos, setZonaNinos] = useState(false);

  // Reseña nueva
  const [nuevoComentario, setNuevoComentario] = useState('');
  const [estrellas, setEstrellas] = useState(5);

  // Login Normal y Admin
  const [modoLogin, setModoLogin] = useState('normal'); // 'normal' | 'admin'
  const [emailLogin, setEmailLogin] = useState('usuario@meriendaya.com');
  const [passLogin, setPassLogin] = useState('123456');

  const cargarNegocios = async () => {
    try {
      const params = new URLSearchParams();
      if (busqueda) params.append('q', busqueda);
      if (rangoPrecio !== 'Todos') params.append('rangoPrecio', rangoPrecio);
      if (tipo !== 'Todos') params.append('tipo', tipo);
      if (tipoComida !== 'Todos') params.append('tipoComida', tipoComida);
      if (vista !== 'Todas') params.append('vista', vista);
      if (espacio !== 'Todos') params.append('espacio', espacio);
      if (tieneWifi) params.append('tieneWifi', 'true');
      if (zonaNinos) params.append('zonaNinos', 'true');

      const response = await fetch(`${API_URL}/negocios?${params.toString()}`);
      const data = await response.json();
      setNegocios(data);
    } catch (err) {
      console.warn('Error conectando a la API:', err.message);
    }
  };

  useEffect(() => {
    cargarNegocios();
  }, [busqueda, rangoPrecio, tipo, tipoComida, vista, espacio, tieneWifi, zonaNinos]);

  const abrirEnGoogleMaps = (lat, lng, nombre) => {
    const url = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
    Linking.openURL(url);
  };

  const iniciarSesion = async () => {
    try {
      const res = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: emailLogin, password: passLogin })
      });
      const data = await res.json();
      if (res.ok) {
        setUsuario(data.usuario);
        setTabActiva(data.usuario.tipoUsuario === 'admin' ? 'admin' : 'mapa');
      } else {
        Alert.alert('Error', data.error || 'Credenciales incorrectas');
      }
    } catch (e) {
      Alert.alert('Error de conexión', 'Verifica que el servidor backend esté corriendo en el puerto 3000');
    }
  };

  const publicarResena = async () => {
    if (!nuevoComentario.trim() || !negocioSeleccionado) return;
    try {
      const res = await fetch(`${API_URL}/resenas`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          idNegocio: negocioSeleccionado.idNegocio,
          idUsuario: usuario.idUsuario,
          usuarioNombre: usuario.nombre,
          comentario: nuevoComentario,
          puntuacion: estrellas
        })
      });
      if (res.ok) {
        setNuevoComentario('');
        const actualizado = await fetch(`${API_URL}/negocios/${negocioSeleccionado.idNegocio}`);
        const data = await actualizado.json();
        setNegocioSeleccionado(data);
        cargarNegocios();
      }
    } catch (e) {
      Alert.alert('Error', 'No se pudo enviar la reseña');
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#0f172a" />

      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.brandTitle}>☕ Merienda Ya</Text>
          <Text style={styles.brandSub}>Hola, {usuario.nombre} ({usuario.tipoUsuario.toUpperCase()})</Text>
        </View>
        <View style={styles.headerButtons}>
          <TouchableOpacity
            style={styles.btnLoginTop}
            onPress={() => {
              setModoLogin('normal');
              setEmailLogin('usuario@meriendaya.com');
              setPassLogin('123456');
              setTabActiva('login');
            }}
          >
            <Text style={styles.btnLoginTopText}>👤 Login</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.btnAdminTop}
            onPress={() => {
              setModoLogin('admin');
              setEmailLogin('admin@meriendaya.com');
              setPassLogin('admin123');
              setTabActiva('login');
            }}
          >
            <Text style={styles.btnAdminTopText}>🛡️ Admin</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Buscador y Chips Rápidos */}
      <View style={styles.searchSection}>
        <TextInput
          style={styles.searchInput}
          placeholder="Buscar cafetería, tortas, vista al río, wifi..."
          value={busqueda}
          onChangeText={setBusqueda}
        />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipsScroll}>
          <TouchableOpacity
            style={[styles.chip, rangoPrecio === '$' && styles.chipActive]}
            onPress={() => setRangoPrecio(rangoPrecio === '$' ? 'Todos' : '$')}
          >
            <Text style={[styles.chipText, rangoPrecio === '$' && styles.chipTextActive]}>💸 Económico ($)</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.chip, tieneWifi && styles.chipActive]}
            onPress={() => setTieneWifi(!tieneWifi)}
          >
            <Text style={[styles.chipText, tieneWifi && styles.chipTextActive]}>📶 Con WiFi</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.chip, zonaNinos && styles.chipActive]}
            onPress={() => setZonaNinos(!zonaNinos)}
          >
            <Text style={[styles.chipText, zonaNinos && styles.chipTextActive]}>🧸 Zona de Niños</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.chip, vista === 'Vista al Río / Lago' && styles.chipActive]}
            onPress={() => setVista(vista === 'Vista al Río / Lago' ? 'Todas' : 'Vista al Río / Lago')}
          >
            <Text style={[styles.chipText, vista === 'Vista al Río / Lago' && styles.chipTextActive]}>🌊 Vista al Río</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.chip, espacio === 'Cowork & Estudio' && styles.chipActive]}
            onPress={() => setEspacio(espacio === 'Cowork & Estudio' ? 'Todos' : 'Cowork & Estudio')}
          >
            <Text style={[styles.chipText, espacio === 'Cowork & Estudio' && styles.chipTextActive]}>💻 Mejor Espacio Cowork</Text>
          </TouchableOpacity>
        </ScrollView>
      </View>

      {/* Contenido Principal */}
      {tabActiva === 'mapa' && (
        <ScrollView style={styles.mainScroll}>
          <Text style={styles.sectionHeading}>
            🗺️ Lugares en el Mapa ({negocios.length}) — Tocá uno para abrir su ventana
          </Text>
          {negocios.map((neg) => (
            <TouchableOpacity
              key={neg.idNegocio}
              style={styles.placeCard}
              onPress={() => setNegocioSeleccionado(neg)}
            >
              <Image source={{ uri: neg.imagenPrincipal }} style={styles.placeImage} />
              <View style={styles.placeCardContent}>
                <View style={styles.rowBetween}>
                  <Text style={styles.placeTitle}>{neg.nombre}</Text>
                  <Text style={styles.ratingBadge}>★ {neg.calificacion}</Text>
                </View>
                <Text style={styles.placeAddress}>📍 {neg.direccion} • {neg.rangoPrecio} (${neg.precioPromedio})</Text>
                <Text style={styles.placeTags}>
                  🥐 {neg.tipoComida} • 🌅 {neg.vista} • ✨ {neg.espacio}
                </Text>
                <View style={styles.amenitiesRow}>
                  {neg.tieneWifi && <Text style={styles.amenityPill}>📶 WiFi</Text>}
                  {neg.zonaNinos && <Text style={styles.amenityPill}>🧸 Zona Niños</Text>}
                  {neg.sinTacc && <Text style={styles.amenityPill}>🌾 Sin TACC</Text>}
                </View>
              </View>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}

      {tabActiva === 'login' && (
        <View style={styles.loginBox}>
          <Text style={styles.loginTitle}>
            {modoLogin === 'admin' ? '🛡️ Inicio de Sesión Administrador / Local' : '👤 Inicio de Sesión Normal'}
          </Text>
          <TextInput
            style={styles.input}
            value={emailLogin}
            onChangeText={setEmailLogin}
            placeholder="Correo electrónico"
            autoCapitalize="none"
          />
          <TextInput
            style={styles.input}
            value={passLogin}
            onChangeText={setPassLogin}
            placeholder="Contraseña"
            secureTextEntry
          />
          <TouchableOpacity style={styles.btnPrimary} onPress={iniciarSesion}>
            <Text style={styles.btnPrimaryText}>Ingresar a Merienda Ya</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* VENTANA MODAL DEL LUGAR AL APRETAR EN EL MAPA */}
      <Modal visible={!!negocioSeleccionado} animationType="slide" onRequestClose={() => setNegocioSeleccionado(null)}>
        {negocioSeleccionado && (
          <SafeAreaView style={styles.modalContainer}>
            <ScrollView>
              <Image source={{ uri: negocioSeleccionado.imagenPrincipal }} style={styles.modalHeroImg} />
              <View style={styles.modalBody}>
                <View style={styles.rowBetween}>
                  <Text style={styles.modalTitle}>{negocioSeleccionado.nombre}</Text>
                  <TouchableOpacity onPress={() => setNegocioSeleccionado(null)} style={styles.btnClose}>
                    <Text style={styles.btnCloseText}>✕ Cerrar</Text>
                  </TouchableOpacity>
                </View>

                <Text style={styles.placeAddress}>
                  📍 {negocioSeleccionado.direccion} • ★ {negocioSeleccionado.calificacion} ({negocioSeleccionado.totalResenas} reseñas)
                </Text>

                {/* Botón para Ir a la Ubicación y abrir Google Maps */}
                <TouchableOpacity
                  style={styles.btnGoogleMaps}
                  onPress={() => abrirEnGoogleMaps(negocioSeleccionado.latitud, negocioSeleccionado.longitud, negocioSeleccionado.nombre)}
                >
                  <Text style={styles.btnGoogleMapsText}>🗺️ Ir a la ubicación (Abrir en Google Maps)</Text>
                </TouchableOpacity>

                {/* 1. APARTADO PARA EL LOCAL (Si el local lo quiere) */}
                {negocioSeleccionado.mostrarApartadoLocal ? (
                  <View style={styles.localSectionBox}>
                    <Text style={styles.localSectionTitle}>🏪 APARTADO OFICIAL DEL LOCAL</Text>
                    <Text style={styles.localDesc}>{negocioSeleccionado.mensajeLocal || negocioSeleccionado.descripcion}</Text>
                    {negocioSeleccionado.promocion ? (
                      <Text style={styles.promoBox}>🎁 Promo: {negocioSeleccionado.promocion}</Text>
                    ) : null}
                    <Text style={styles.subHeading}>🍽️ Menú y Especialidades:</Text>
                    {(negocioSeleccionado.productos || []).map((p) => (
                      <View key={p.idProducto} style={styles.menuItemRow}>
                        <Text style={styles.menuItemName}>{p.nombre}</Text>
                        <Text style={styles.menuItemPrice}>${p.precio}</Text>
                      </View>
                    ))}
                  </View>
                ) : (
                  <View style={styles.unclaimedBox}>
                    <Text style={styles.unclaimedText}>
                      ℹ️ Este lugar no tiene apartado comercial oficial activo. Mirá debajo todo lo que dice la gente.
                    </Text>
                  </View>
                )}

                {/* 2. DEBAJO: TODO LO QUE DICE LA GENTE */}
                <View style={styles.communitySectionBox}>
                  <Text style={styles.communityTitle}>💬 Todo lo que dice la gente ({negocioSeleccionado.totalResenas})</Text>

                  <View style={styles.addReviewBox}>
                    <Text style={styles.subHeading}>Dejá tu opinión (1 a 5 ★):</Text>
                    <View style={styles.starsRow}>
                      {[1, 2, 3, 4, 5].map((n) => (
                        <TouchableOpacity
                          key={n}
                          style={[styles.starBtn, estrellas === n && styles.starBtnActive]}
                          onPress={() => setEstrellas(n)}
                        >
                          <Text>{n} ★</Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                    <TextInput
                      style={styles.input}
                      placeholder="Escribí qué tal la merienda, el WiFi o la vista..."
                      value={nuevoComentario}
                      onChangeText={setNuevoComentario}
                    />
                    <TouchableOpacity style={styles.btnPrimary} onPress={publicarResena}>
                      <Text style={styles.btnPrimaryText}>Publicar Reseña</Text>
                    </TouchableOpacity>
                  </View>

                  {(negocioSeleccionado.resenas || []).map((r) => (
                    <View key={r.idResena} style={styles.reviewItem}>
                      <Text style={styles.reviewAuthor}>👤 {r.usuarioNombre} • {'★'.repeat(r.puntuacion)}</Text>
                      <Text style={styles.reviewComment}>"{r.comentario}"</Text>
                      {r.respuestaLocal ? (
                        <Text style={styles.ownerReply}>🏪 Respuesta del local: {r.respuestaLocal}</Text>
                      ) : null}
                    </View>
                  ))}
                </View>
              </View>
            </ScrollView>
          </SafeAreaView>
        )}
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  header: {
    backgroundColor: '#0f172a',
    padding: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  brandTitle: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
  brandSub: { color: '#94a3b8', fontSize: 11 },
  headerButtons: { flexDirection: 'row', gap: 8 },
  btnLoginTop: { backgroundColor: '#0f766e', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },
  btnLoginTopText: { color: '#fff', fontSize: 12, fontWeight: 'bold' },
  btnAdminTop: { backgroundColor: '#334155', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },
  btnAdminTopText: { color: '#fcd34d', fontSize: 12, fontWeight: 'bold' },
  searchSection: { padding: 12, backgroundColor: '#fff', borderBottomWidth: 1, borderColor: '#e2e8f0' },
  searchInput: { backgroundColor: '#f1f5f9', padding: 10, borderRadius: 10, fontSize: 13, marginBottom: 8 },
  chipsScroll: { flexDirection: 'row' },
  chip: { backgroundColor: '#f1f5f9', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, marginRight: 8 },
  chipActive: { backgroundColor: '#0f766e' },
  chipText: { fontSize: 12, fontWeight: 'bold', color: '#0f172a' },
  chipTextActive: { color: '#fff' },
  mainScroll: { padding: 12 },
  sectionHeading: { fontSize: 14, fontWeight: 'bold', marginBottom: 10, color: '#0f172a' },
  placeCard: { backgroundColor: '#fff', borderRadius: 14, marginBottom: 12, overflow: 'hidden', borderWidth: 1, borderColor: '#e2e8f0' },
  placeImage: { width: '100%', height: 140 },
  placeCardContent: { padding: 12 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  placeTitle: { fontSize: 16, fontWeight: 'bold', color: '#0f172a' },
  ratingBadge: { backgroundColor: '#fef3c7', color: '#92400e', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8, fontWeight: 'bold' },
  placeAddress: { fontSize: 12, color: '#64748b', marginVertical: 4 },
  placeTags: { fontSize: 12, color: '#0f766e', fontWeight: '600' },
  amenitiesRow: { flexDirection: 'row', gap: 6, marginTop: 6 },
  amenityPill: { backgroundColor: '#f1f5f9', fontSize: 11, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  loginBox: { padding: 20, backgroundColor: '#fff', margin: 16, borderRadius: 16 },
  loginTitle: { fontSize: 17, fontWeight: 'bold', marginBottom: 12 },
  input: { borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 10, padding: 10, marginBottom: 10, backgroundColor: '#fff' },
  btnPrimary: { backgroundColor: '#0f766e', padding: 12, borderRadius: 10, alignItems: 'center' },
  btnPrimaryText: { color: '#fff', fontWeight: 'bold' },
  modalContainer: { flex: 1, backgroundColor: '#fff' },
  modalHeroImg: { width: '100%', height: 200 },
  modalBody: { padding: 16 },
  modalTitle: { fontSize: 22, fontWeight: 'bold', color: '#0f172a' },
  btnClose: { backgroundColor: '#e2e8f0', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },
  btnCloseText: { fontWeight: 'bold' },
  btnGoogleMaps: { backgroundColor: '#2563eb', padding: 13, borderRadius: 12, alignItems: 'center', marginVertical: 12 },
  btnGoogleMapsText: { color: '#fff', fontWeight: 'bold', fontSize: 14 },
  localSectionBox: { backgroundColor: '#f0fdfa', borderColor: '#99f6e4', borderWidth: 2, borderRadius: 14, padding: 14, marginBottom: 16 },
  localSectionTitle: { color: '#0f766e', fontWeight: 'bold', fontSize: 12, marginBottom: 4 },
  localDesc: { fontSize: 13, color: '#1e293b', marginBottom: 8 },
  promoBox: { backgroundColor: '#fef3c7', color: '#92400e', padding: 8, borderRadius: 8, fontSize: 12, fontWeight: 'bold', marginBottom: 8 },
  subHeading: { fontWeight: 'bold', fontSize: 13, marginVertical: 6 },
  menuItemRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4, borderBottomWidth: 1, borderColor: '#e2e8f0' },
  menuItemName: { fontSize: 13 },
  menuItemPrice: { fontSize: 13, fontWeight: 'bold', color: '#0f766e' },
  unclaimedBox: { backgroundColor: '#f8fafc', padding: 12, borderRadius: 10, marginBottom: 14, borderWidth: 1, borderColor: '#cbd5e1' },
  unclaimedText: { fontSize: 12, color: '#64748b' },
  communitySectionBox: { borderTopWidth: 1, borderColor: '#e2e8f0', paddingTop: 14 },
  communityTitle: { fontSize: 17, fontWeight: 'bold', marginBottom: 10 },
  addReviewBox: { backgroundColor: '#f8fafc', padding: 12, borderRadius: 12, marginBottom: 14 },
  starsRow: { flexDirection: 'row', gap: 6, marginBottom: 8 },
  starBtn: { padding: 6, borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 6, backgroundColor: '#fff' },
  starBtnActive: { backgroundColor: '#fef3c7', borderColor: '#f59e0b' },
  reviewItem: { paddingVertical: 10, borderBottomWidth: 1, borderColor: '#e2e8f0' },
  reviewAuthor: { fontWeight: 'bold', fontSize: 13 },
  reviewComment: { fontSize: 13, color: '#334155', marginTop: 4 },
  ownerReply: { fontSize: 12, color: '#0f766e', marginTop: 6, backgroundColor: '#f0fdfa', padding: 6, borderRadius: 6 }
});

