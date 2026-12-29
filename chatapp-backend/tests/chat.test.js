const assert = require('node:assert/strict');
const { after, before, describe, it, mock } = require('node:test');
const mongoose = require('mongoose');
const request = require('supertest');
const { io: connect } = require('socket.io-client');

const { mongoUrl } = require('../config');
const { app, server, io } = require('../app');
const User = require('../models/userModel');

const PASSWORD = 'a-long-test-password';
let alice, bob, eve;

const signUp = async (username) => {
    const res = await request(app)
        .post('/api/users/signup')
        .send({ username, email: `${username}@example.com`, password: PASSWORD });
    const auth = { Authorization: `Bearer ${res.body.token}` };
    const me = await request(app).get('/api/users/me').set(auth);
    return { id: me.body._id, token: res.body.token, auth };
};
const send = (from, to, content) =>
    request(app)
        .post('/api/chat/messages')
        .set(from.auth)
        .send({ receiver: to.id, content });
const history = (who, other) =>
    request(app).get(`/api/chat/history/${other.id}`).set(who.auth);
const next = (socket, event) =>
    new Promise((resolve) => socket.once(event, resolve));

before(async () => {
    await mongoose.connect(mongoUrl);
    await mongoose.connection.dropDatabase();
    await User.init();
    await new Promise((resolve) => server.listen(0, resolve));
    [alice, bob, eve] = await Promise.all(['alice', 'bob', 'eve'].map(signUp));
});

after(async () => {
    await io.close();
    await new Promise((resolve) => setTimeout(resolve, 200)); // let offline updates finish
    await mongoose.disconnect();
});

describe('accounts', () => {
    it('logs in with the right password only', async () => {
        const login = (password) =>
            request(app).post('/api/users/login').send({ username: 'alice', password });
        assert.ok((await login(PASSWORD)).body.token);
        assert.equal((await login('wrong-password')).status, 401);
    });

    it('never sends out a password hash', async () => {
        const me = await request(app).get('/api/users/me').set(alice.auth);
        assert.equal(me.body.username, 'alice');
        assert.equal(me.body.password, undefined);
    });

    it('lists other users without their emails, and only when logged in', async () => {
        const res = await request(app).get('/api/users').set(alice.auth);
        assert.deepEqual(res.body.map((u) => u.username), ['bob', 'eve']);
        assert.equal(res.body[0].email, undefined);
        assert.equal((await request(app).get('/api/users')).status, 401);
    });

    it('rejects query objects, missing fields and short passwords', async () => {
        const post = (path, body) => request(app).post(`/api/users/${path}`).send(body);
        const sneaky = { username: { $ne: null }, password: PASSWORD };
        assert.equal((await post('login', sneaky)).status, 400);
        assert.equal((await post('signup', {})).status, 400);
        const short = { username: 'dan', email: 'dan@example.com', password: 'short' };
        assert.equal((await post('signup', short)).status, 400);
    });

    it('refuses a name that is taken', async () => {
        const res = await request(app)
            .post('/api/users/signup')
            .send({ username: 'alice', email: 'new@example.com', password: PASSWORD });
        assert.equal(res.status, 409);
    });
});

describe('login limit', () => {
    it('blocks an address after too many failures', async () => {
        const attempt = () =>
            request(app)
                .post('/api/users/login')
                .send({ username: 'alice', password: 'wrong-password' });
        let last;
        for (let i = 0; i < 21; i++) last = await attempt();
        assert.equal(last.status, 429);
    });
});

describe('messages', () => {
    it('shows a conversation to the two people in it and nobody else', async () => {
        await send(alice, bob, 'hi bob');
        await send(bob, alice, 'hi alice');
        const texts = (res) => res.body.map((m) => m.content);
        assert.deepEqual(texts(await history(alice, bob)), ['hi bob', 'hi alice']);
        assert.deepEqual(texts(await history(bob, alice)), ['hi bob', 'hi alice']);
        assert.deepEqual(texts(await history(eve, alice)), []);
        assert.deepEqual(texts(await history(eve, bob)), []);
    });

    it('ignores a made-up sender', async () => {
        const res = await request(app)
            .post('/api/chat/messages')
            .set(eve.auth)
            .send({ sender: alice.id, receiver: bob.id, content: 'I am alice' });
        assert.equal(res.body.sender, eve.id);
    });

    it('rejects empty messages, long messages and unknown people', async () => {
        assert.equal((await send(alice, bob, '  ')).status, 400);
        assert.equal((await send(alice, bob, 'x'.repeat(2001))).status, 400);
        assert.equal((await send(alice, { id: 'nobody' }, 'hi')).status, 404);
    });
});

describe('live updates', () => {
    const open = (token) =>
        connect(`http://localhost:${server.address().port}`, {
            auth: { token },
            transports: ['websocket'],
            reconnection: false
        });

    it('delivers to the receiver and not to bystanders', async () => {
        const [bobSocket, eveSocket] = [open(bob.token), open(eve.token)];
        await Promise.all([next(bobSocket, 'connect'), next(eveSocket, 'connect')]);
        const overheard = mock.fn();
        eveSocket.on('message', overheard);

        const arrived = next(bobSocket, 'message');
        await send(alice, bob, 'live!');
        assert.equal((await arrived).content, 'live!');

        // A message for eve proves her connection works, so silence above means privacy.
        const forEve = next(eveSocket, 'message');
        await send(alice, eve, 'just for eve');
        await forEve;
        assert.equal(overheard.mock.callCount(), 1);

        const bobLeft = new Promise((resolve) =>
            eveSocket.on('status', (s) => s.userId === bob.id && !s.online && resolve())
        );
        bobSocket.close();
        await bobLeft;
        eveSocket.close();
    });

    it('refuses a connection with a bad token', async () => {
        const socket = open('nonsense');
        assert.equal((await next(socket, 'connect_error')).message, 'Please log in.');
        socket.close();
    });
});
