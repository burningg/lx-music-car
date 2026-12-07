package cn.toside.music.car.adb;

import android.content.Context;
import android.util.Base64;

import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.math.BigInteger;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.KeyFactory;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.PrivateKey;
import java.security.PublicKey;
import java.security.Signature;
import java.security.interfaces.RSAPublicKey;
import java.security.spec.PKCS8EncodedKeySpec;
import java.security.spec.X509EncodedKeySpec;

/** The app's own ADB key, kept in no-backup storage; adbd remembers it after the driver allows it once. */
public final class AdbKey {
  private static final String DIR = "adb";
  private static final String PRIVATE = "adbkey.private";
  private static final String PUBLIC = "adbkey.public";
  private static final int KEY_BITS = 2048;
  private static final String NAME = " lxmusiccar@headunit";
  // adbd verifies the token as a SHA-1 digest, so the signature carries SHA-1's DigestInfo prefix.
  private static final byte[] SHA1_DIGEST_INFO = {
    0x30, 0x21, 0x30, 0x09, 0x06, 0x05, 0x2b, 0x0e, 0x03, 0x02, 0x1a, 0x05, 0x00, 0x04, 0x14,
  };

  private AdbKey() {}

  public static synchronized KeyPair load(Context context) throws GeneralSecurityException, IOException {
    File dir = new File(context.getNoBackupFilesDir(), DIR);
    File privateFile = new File(dir, PRIVATE);
    File publicFile = new File(dir, PUBLIC);
    if (privateFile.isFile() && publicFile.isFile()) {
      try {
        KeyFactory factory = KeyFactory.getInstance("RSA");
        return new KeyPair(
          factory.generatePublic(new X509EncodedKeySpec(read(publicFile))),
          factory.generatePrivate(new PKCS8EncodedKeySpec(read(privateFile))));
      } catch (GeneralSecurityException | IOException ignored) {
        // A damaged key is replaced; the driver is asked again on the next explicit authorization.
      }
    }
    KeyPairGenerator generator = KeyPairGenerator.getInstance("RSA");
    generator.initialize(KEY_BITS);
    KeyPair pair = generator.generateKeyPair();
    if (!dir.isDirectory() && !dir.mkdirs()) throw new IOException("cannot create " + dir);
    write(privateFile, pair.getPrivate().getEncoded());
    write(publicFile, pair.getPublic().getEncoded());
    return pair;
  }

  static byte[] sign(byte[] token, PrivateKey key) throws GeneralSecurityException {
    Signature signature = Signature.getInstance("NONEwithRSA");
    signature.initSign(key);
    signature.update(SHA1_DIGEST_INFO);
    signature.update(token);
    return signature.sign();
  }

  /**
   * The public key in adbd's format (AOSP android_pubkey): modulus length in 32-bit words,
   * n0inv = -1/n mod 2^32, the modulus and R^2 mod n (R = 2^2048) little-endian, the exponent;
   * then Base64, a name and a NUL.
   */
  static byte[] publicKeyMessage(PublicKey key) {
    RSAPublicKey rsa = (RSAPublicKey) key;
    BigInteger n = rsa.getModulus();
    int bytes = KEY_BITS / 8;
    BigInteger r32 = BigInteger.ONE.shiftLeft(32);
    BigInteger n0inv = r32.subtract(n.mod(r32).modInverse(r32));
    BigInteger rr = BigInteger.ONE.shiftLeft(2 * KEY_BITS).mod(n);
    ByteBuffer blob = ByteBuffer.allocate(4 + 4 + bytes + bytes + 4).order(ByteOrder.LITTLE_ENDIAN);
    blob.putInt(KEY_BITS / 32);
    blob.putInt(n0inv.intValue());
    blob.put(littleEndian(n, bytes));
    blob.put(littleEndian(rr, bytes));
    blob.putInt(rsa.getPublicExponent().intValue());
    String text = Base64.encodeToString(blob.array(), Base64.NO_WRAP) + NAME + "\u0000";
    return text.getBytes(StandardCharsets.UTF_8);
  }

  private static byte[] littleEndian(BigInteger value, int size) {
    byte[] big = value.toByteArray(); // big-endian, possibly with a leading sign byte
    byte[] out = new byte[size];
    for (int i = 0; i < size && i < big.length; i++) out[i] = big[big.length - 1 - i];
    return out;
  }

  private static byte[] read(File file) throws IOException {
    try (InputStream in = new FileInputStream(file)) {
      byte[] data = new byte[(int) file.length()];
      int offset = 0;
      while (offset < data.length) {
        int count = in.read(data, offset, data.length - offset);
        if (count < 0) throw new IOException("short read");
        offset += count;
      }
      return data;
    }
  }

  private static void write(File file, byte[] data) throws IOException {
    try (OutputStream out = new FileOutputStream(file)) {
      out.write(data);
    }
  }
}
