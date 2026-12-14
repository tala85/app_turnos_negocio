# Playbook de incidentes — TurnosPro

## Escenario A: sospecha de fuga de TOKEN_ENC_KEY
Impacto: los tokens OAuth de las dueñas podrían descifrarse.
1. Rotar la llave: generar nueva (`node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`),
   actualizar `TOKEN_ENC_KEY` en Vercel (Production+Preview+Development) y en `.env.local`. Redeploy.
2. Ejecutar break-glass: `/super-admin/seguridad` → pegar `REVOCACION_KEY` → escribir REVOCAR → ejecutar.
   (Borra todos los tokens; no necesita descifrar nada, funciona con la llave nueva.)
3. Avisar a cada dueña (WhatsApp/mail): "Por seguridad reconectá tu cuenta de MP desde 💳 Cobros".
4. Revisar `mp_auditoria` y logs de Vercel para acotar la ventana de exposición.
5. Post-mortem: cómo se filtró, qué rotar además, qué alerta agregar.

## Escenario B: sospecha de fuga de MP_CLIENT_SECRET
1. En developers.mercadopago.com → app Turno-Pro → regenerar Client Secret.
2. Actualizar `MP_CLIENT_SECRET` en Vercel. Redeploy.
3. Los tokens de las dueñas siguen válidos (no dependen del secret); NO hace falta revocar todo.
4. Revisar auditoría por conexiones no reconocidas.

## Escenario C: webhook falsificado / spike de firmas inválidas
1. Confirmar en logs el patrón (`[webhook] Firma inválida`).
2. La doble verificación ya bloquea el efecto; verificar que ninguna reserva pasó a `pagada` sin pago real:
   `select r.id from reservas r left join pagos p on p.reserva_id = r.id where r.estado='pagada' and p.id is null;`
3. Si hay filas: marcar esas reservas como `cancelada` y liberar sus turnos manualmente.
4. Rotar `MP_WEBHOOK_SECRET` en el panel de MP y en Vercel. Redeploy.

## Escenario D: dueña phisheada (su cuenta de MP, no nuestro sistema)
1. Indicarle: cambiar password de MP + activar 2FA + revocar apps desconocidas en su cuenta de MP.
2. Desde nuestro lado: desconectar su estudio (o break-glass si son varios) y que reconecte limpio.
3. Revisar `mp_auditoria` de ese estudio por eventos no reconocidos.

## Contactos y llaves
- Dónde viven: Vercel Environment Variables + gestor de contraseñas del operador.
- Nunca por chat/mail. Rotación trimestral de ADMIN_SECRET y REVOCACION_KEY recomendada.