let carrito = [];
let totalGeneral = 0;

function agregarAlPedido(nombreTaco, precioBase, idCantidad, idQueso) {
    const cantidadInput = document.getElementById(idCantidad);
    const quesoCheckbox = document.getElementById(idQueso);
    
    const cantidad = parseInt(cantidadInput.value);
    
    if (isNaN(cantidad) || cantidad <= 0) {
        alert("Por favor, selecciona al menos 1 taco.");
        return;
    }

    const llevaQueso = quesoCheckbox.checked;
    const precioUnitario = llevaQueso ? precioBase + 5 : precioBase;
    const subtotal = precioUnitario * cantidad;
    const descripcion = llevaQueso ? `${nombreTaco} (Con Queso)` : `${nombreTaco} (Sin Queso)`;

    carrito.push({
        descripcion: descripcion,
        cantidad: cantidad,
        subtotal: subtotal
    });

    // Reiniciar controles de la tarjeta
    cantidadInput.value = 0;
    quesoCheckbox.checked = false;

    actualizarVistaPedido();
}

function actualizarVistaPedido() {
    const lista = document.getElementById('lista-pedido');
    const totalSpan = document.getElementById('total-precio');
    
    lista.innerHTML = '';
    totalGeneral = 0;

    if (carrito.length === 0) {
        lista.innerHTML = '<li class="vacio">Aún no has agregado tacos a tu orden.</li>';
        totalSpan.textContent = '$0';
        return;
    }

    carrito.forEach((item) => {
        totalGeneral += item.subtotal;
        const li = document.createElement('li');
        li.innerHTML = `<span><strong>${item.cantidad}x</strong> ${item.descripcion}</span> <span>$${item.subtotal}</span>`;
        lista.appendChild(li);
    });

    totalSpan.textContent = `$${totalGeneral}`;
}

function limpiarPedido() {
    carrito = [];
    actualizarVistaPedido();
}

function enviarWhatsApp(numero) {
    if (carrito.length === 0) {
        alert("¡Tu orden está vacía! Agrega unos tacos primero.");
        return;
    }

    let mensaje = "¡Hola Tacos Pechochos! 🌮 Me gustaría hacer el siguiente pedido:%0A%0A";
    
    carrito.forEach(item => {
        mensaje += `• ${item.cantidad}x ${item.descripcion} - $${item.subtotal}%0A`;
    });

    mensaje += `%0A*Total a pagar: $${totalGeneral}*%0A%0A¿En cuánto tiempo queda listo?`;

    const url = `https://wa.me/${numero}?text=${mensaje}`;
    window.open(url, '_blank');
}