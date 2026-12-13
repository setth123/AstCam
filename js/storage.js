async function root() {
  return (await navigator.storage.getDirectory()).getDirectoryHandle('sessions', { create: true });
}

async function write(directory, name, data) {
  const handle = await directory.getFileHandle(name, { create: true });
  const stream = await handle.createWritable();
  await stream.write(data);
  await stream.close();
}

export async function createSession() {
  return (await root()).getDirectoryHandle(crypto.randomUUID(), { create: true });
}

export async function saveFrame(session, number, blob, metadata) {
  const name = String(number).padStart(6, '0');
  await write(session, `${name}.jpg`, blob);
  await write(session, `${name}.json`, JSON.stringify(metadata));
}

export async function readFrame(id, number) {
  const directory = await (await root()).getDirectoryHandle(id);
  const handle = await directory.getFileHandle(`${String(number).padStart(6, '0')}.jpg`);
  return handle.getFile();
}

export async function saveFrameMetadata(id, metadata) {
  const directory = await (await root()).getDirectoryHandle(id);
  await write(directory, `${String(metadata.number).padStart(6, '0')}.json`, JSON.stringify(metadata));
}

export async function listSessions() {
  const sessions = [];
  for await (const [id, directory] of await root()) {
    if (directory.kind !== 'directory') continue;
    const frames = [];
    for await (const [name, handle] of directory) {
      if (handle.kind === 'file' && name.endsWith('.json')) {
        const metadata = JSON.parse(await (await handle.getFile()).text());
        frames.push(metadata);
      }
    }
    frames.sort((a, b) => a.number - b.number);
    sessions.push({ id, frames });
  }
  return sessions;
}
