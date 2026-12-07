package cn.toside.music.car.adb;

import java.io.BufferedInputStream;
import java.io.Closeable;
import java.io.EOFException;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.net.Socket;
import java.net.SocketTimeoutException;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.KeyPair;

/**
 * A shell on the head unit's own adbd ("ADB over network", 127.0.0.1:5555), using the plain ADB
 * protocol (AOSP adb/protocol.txt). The TLS pairing flavour of Android 11+ wireless debugging is not
 * supported.
 *
 * adbd trusts the key once the driver allows it in the car's "Allow debugging?" dialog. Only
 * {@code connect(true)} offers the key, so background use can never bring that dialog up.
 */
public final class LocalAdb implements Closeable {
  public enum Access { READY, NOT_APPROVED, UNREACHABLE, UNSUPPORTED }

  private static final int CNXN = 0x4e584e43;
  private static final int AUTH = 0x48545541;
  private static final int OPEN = 0x4e45504f;
  private static final int OKAY = 0x59414b4f;
  private static final int CLSE = 0x45534c43;
  private static final int WRTE = 0x45545257;
  private static final int STLS = 0x534c5453;
  private static final int VERSION = 0x01000000;
  private static final int MAX_PAYLOAD = 256 * 1024;
  private static final int AUTH_TOKEN = 1;
  private static final int AUTH_SIGNATURE = 2;
  private static final int AUTH_PUBLIC_KEY = 3;
  private static final int HEADER_BYTES = 24;

  private static final String HOST = "127.0.0.1";
  private static final int PORT = 5555;
  private static final int CONNECT_TIMEOUT_MS = 2_000;
  private static final int READ_TIMEOUT_MS = 5_000;
  private static final long APPROVAL_TIMEOUT_MS = 60_000;
  private static final long APPROVAL_POLL_MS = 1_000;

  private final KeyPair key;
  private Socket socket;
  private InputStream input;
  private OutputStream output;
  private int nextStreamId = 1;

  public LocalAdb(KeyPair key) {
    this.key = key;
  }

  public synchronized Access connect(boolean mayAsk) {
    if (socket != null && !socket.isClosed()) return Access.READY;
    try {
      Socket opened = new Socket();
      socket = opened;
      opened.connect(new InetSocketAddress(HOST, PORT), CONNECT_TIMEOUT_MS);
      opened.setSoTimeout(READ_TIMEOUT_MS);
      opened.setTcpNoDelay(true);
      input = new BufferedInputStream(opened.getInputStream());
      output = opened.getOutputStream();
      send(CNXN, VERSION, MAX_PAYLOAD, "host::\u0000".getBytes(StandardCharsets.UTF_8));
      Access access = handshake(mayAsk);
      if (access != Access.READY) closeQuietly();
      return access;
    } catch (IOException | GeneralSecurityException e) {
      closeQuietly();
      return Access.UNREACHABLE;
    }
  }

  /** Runs {@code command} in adbd's shell and returns its output, or null if the link failed. */
  public synchronized String shell(String command) {
    if ((socket == null || socket.isClosed()) && connect(false) != Access.READY) return null;
    try {
      int local = nextStreamId++;
      send(OPEN, local, 0, ("shell:" + command + "\u0000").getBytes(StandardCharsets.UTF_8));
      int remote = 0;
      StringBuilder text = new StringBuilder();
      while (true) {
        Packet packet = receive();
        if (packet.command == OKAY && packet.arg1 == local) {
          remote = packet.arg0;
        } else if (packet.command == WRTE && packet.arg1 == local) {
          text.append(new String(packet.payload, StandardCharsets.UTF_8));
          send(OKAY, local, packet.arg0, new byte[0]);
        } else if (packet.command == CLSE && packet.arg1 == local) {
          if (remote != 0) send(CLSE, local, remote, new byte[0]);
          return text.toString().trim();
        } else if (packet.command == WRTE) {
          // A stream left over from an interrupted command: close it and keep waiting for ours.
          send(CLSE, packet.arg1, packet.arg0, new byte[0]);
        }
      }
    } catch (IOException e) {
      closeQuietly();
      return null;
    }
  }

  @Override
  public synchronized void close() {
    closeQuietly();
  }

  private Access handshake(boolean mayAsk) throws IOException, GeneralSecurityException {
    Packet packet = receive();
    if (packet.command == STLS) return Access.UNSUPPORTED;
    if (packet.command == CNXN) return Access.READY;
    if (packet.command != AUTH || packet.arg0 != AUTH_TOKEN) return Access.UNREACHABLE;
    send(AUTH, AUTH_SIGNATURE, 0, AdbKey.sign(packet.payload, key.getPrivate()));
    packet = receive();
    if (packet.command == CNXN) return Access.READY;
    if (!mayAsk) return Access.NOT_APPROVED;
    // adbd does not know the key yet: offering it opens the approval dialog on the car's screen.
    send(AUTH, AUTH_PUBLIC_KEY, 0, AdbKey.publicKeyMessage(key.getPublic()));
    return awaitApproval();
  }

  private Access awaitApproval() throws IOException {
    long deadline = System.currentTimeMillis() + APPROVAL_TIMEOUT_MS;
    while (System.currentTimeMillis() < deadline) {
      // Read only once a whole header is waiting, so a poll never splits a packet.
      if (input.available() >= HEADER_BYTES) {
        return receive().command == CNXN ? Access.READY : Access.NOT_APPROVED;
      }
      // Some head units save the allowed key without answering the waiting connection.
      try (LocalAdb probe = new LocalAdb(key)) {
        if (probe.connect(false) == Access.READY) {
          closeQuietly();
          return connect(false);
        }
      }
      try {
        Thread.sleep(APPROVAL_POLL_MS);
      } catch (InterruptedException e) {
        Thread.currentThread().interrupt();
        return Access.NOT_APPROVED;
      }
    }
    return Access.NOT_APPROVED;
  }

  private void send(int command, int arg0, int arg1, byte[] payload) throws IOException {
    if (output == null) throw new IOException("not connected");
    int sum = 0;
    for (byte b : payload) sum += b & 0xff; // adbd before protocol 0x01000001 checks this sum
    ByteBuffer buffer = ByteBuffer.allocate(HEADER_BYTES + payload.length).order(ByteOrder.LITTLE_ENDIAN);
    buffer.putInt(command).putInt(arg0).putInt(arg1).putInt(payload.length).putInt(sum).putInt(~command).put(payload);
    output.write(buffer.array());
    output.flush();
  }

  private Packet receive() throws IOException {
    if (input == null) throw new IOException("not connected");
    ByteBuffer header = ByteBuffer.wrap(readFully(HEADER_BYTES)).order(ByteOrder.LITTLE_ENDIAN);
    int command = header.getInt();
    int arg0 = header.getInt();
    int arg1 = header.getInt();
    int length = header.getInt();
    header.getInt(); // payload sum
    if (header.getInt() != ~command || length < 0 || length > MAX_PAYLOAD) throw new IOException("bad ADB header");
    return new Packet(command, arg0, arg1, readFully(length));
  }

  private byte[] readFully(int count) throws IOException {
    byte[] bytes = new byte[count];
    int offset = 0;
    while (offset < count) {
      int read;
      try {
        read = input.read(bytes, offset, count - offset);
      } catch (SocketTimeoutException e) {
        throw new IOException("ADB read timed out", e);
      }
      if (read < 0) throw new EOFException("ADB stream ended");
      offset += read;
    }
    return bytes;
  }

  private void closeQuietly() {
    if (socket != null) {
      try {
        socket.close();
      } catch (IOException ignored) {
      }
    }
    socket = null;
    input = null;
    output = null;
    nextStreamId = 1;
  }

  private static final class Packet {
    final int command;
    final int arg0;
    final int arg1;
    final byte[] payload;

    Packet(int command, int arg0, int arg1, byte[] payload) {
      this.command = command;
      this.arg0 = arg0;
      this.arg1 = arg1;
      this.payload = payload;
    }
  }
}
