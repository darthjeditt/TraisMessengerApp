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

beforeAll(async () => {
    await mongoose.connect(mongoUrl);
    await mongoose.connection.dropDatabase();
    await User.init();
    await new Promise((resolve) => server.listen(0, resolve));
    [alice, bob, eve] = await Promise.all(['alice', 'bob', 'eve'].map(signUp));
});

afterAll(async () => {
    await io.close();
    await new Promise((resolve) => setTimeout(resolve, 200)); // let offline updates finish
    await mongoose.disconnect();
});

describe('accounts', () => {
    it('logs in with the right password only', async () => {
        const login = (password) =>
            request(app).post('/api/users/login').send({ username: 'alice', password });
        expect((await login(PASSWORD)).body.token).toBeTruthy();
        expect((await login('wrong-password')).status).toBe(401);
    });

    it('never sends out a password hash', async () => {
        const me = await request(app).get('/api/users/me').set(alice.auth);
        expect(me.body.username).toBe('alice');
        expect(me.body.password).toBeUndefined();
    });

    it('lists other users without their emails, and only when logged in', async () => {
        const res = await request(app).get('/api/users').set(alice.auth);
        expect(res.body.map((u) => u.username)).toEqual(['bob', 'eve']);
        expect(res.body[0].email).toBeUndefined();
        expect((await request(app).get('/api/users')).status).toBe(401);
    });

    it('rejects query objects, missing fields and short passwords', async () => {
        const post = (path, body) => request(app).post(`/api/users/${path}`).send(body);
        const sneaky = { username: { $ne: null }, password: PASSWORD };
        expect((await post('login', sneaky)).status).toBe(400);
        expect((await post('signup', {})).status).toBe(400);
        const short = { username: 'dan', email: 'dan@example.com', password: 'short' };
        expect((await post('signup', short)).status).toBe(400);
    });

    it('refuses a name that is taken', async () => {
        const res = await request(app)
            .post('/api/users/signup')
            .send({ username: 'alice', email: 'new@example.com', password: PASSWORD });
        expect(res.status).toBe(409);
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
        expect(last.status).toBe(429);
    });
});

describe('messages', () => {
    it('shows a conversation to the two people in it and nobody else', async () => {
        await send(alice, bob, 'hi bob');
        await send(bob, alice, 'hi alice');
        const texts = (res) => res.body.map((m) => m.content);
        expect(texts(await history(alice, bob))).toEqual(['hi bob', 'hi alice']);
        expect(texts(await history(bob, alice))).toEqual(['hi bob', 'hi alice']);
        expect(texts(await history(eve, alice))).toEqual([]);
        expect(texts(await history(eve, bob))).toEqual([]);
    });

    it('ignores a made-up sender', async () => {
        const res = await request(app)
            .post('/api/chat/messages')
            .set(eve.auth)
            .send({ sender: alice.id, receiver: bob.id, content: 'I am alice' });
        expect(res.body.sender).toBe(eve.id);
    });

    it('rejects empty messages, long messages and unknown people', async () => {
        expect((await send(alice, bob, '  ')).status).toBe(400);
        expect((await send(alice, bob, 'x'.repeat(2001))).status).toBe(400);
        expect((await send(alice, { id: 'nobody' }, 'hi')).status).toBe(404);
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
        const overheard = jest.fn();
        eveSocket.on('message', overheard);

        const arrived = next(bobSocket, 'message');
        await send(alice, bob, 'live!');
        expect((await arrived).content).toBe('live!');

        // A message for eve proves her connection works, so silence above means privacy.
        const forEve = next(eveSocket, 'message');
        await send(alice, eve, 'just for eve');
        await forEve;
        expect(overheard).toHaveBeenCalledTimes(1);

        const bobLeft = new Promise((resolve) =>
            eveSocket.on('status', (s) => s.userId === bob.id && !s.online && resolve())
        );
        bobSocket.close();
        await bobLeft;
        eveSocket.close();
    });

    it('refuses a connection with a bad token', async () => {
        const socket = open('nonsense');
        expect((await next(socket, 'connect_error')).message).toBe('Please log in.');
        socket.close();
    });
});
