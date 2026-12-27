//! The rules are shared by the TV, desktop and phone. No platform dependencies.
use std::cell::RefCell;
const MAX: usize = 96;
const NONE: u32 = 99;
#[derive(Clone, Copy, Default)]
struct Tile {
    x: i8,
    y: i8,
    z: i8,
    kind: u8,
}
#[derive(Clone, Copy)]
struct Board {
    tiles: [Tile; MAX],
    alive: u128,
    len: usize,
    seed: u32,
}
impl Board {
    fn random(&mut self, n: usize) -> usize {
        self.seed ^= self.seed << 13;
        self.seed ^= self.seed >> 17;
        self.seed ^= self.seed << 5;
        self.seed as usize % n
    }
    fn mix<T>(&mut self, v: &mut [T]) {
        for i in (1..v.len()).rev() {
            let j = self.random(i + 1);
            v.swap(i, j);
        }
    }
    fn new(seed: u32, size: u32) -> Self {
        let mut b = Self {
            tiles: [Tile::default(); MAX],
            alive: 0,
            len: 0,
            seed: seed.max(1),
        };
        // Positions in half-tile units. The highest layers use offset seams.
        if size == 0 {
            for r in 0..4 {
                let gap = if r == 0 || r == 3 { 1 } else { 0 };
                for c in gap..6 - gap {
                    b.add(c * 2, r * 2, 0)
                }
            }
            for c in 1..5 {
                b.add(c * 2, 3, 1)
            }
        } else if size == 1 {
            // 45+21+6. Arches across the lagoon or a flower with four wings.
            if seed % 2 == 1 {
                for r in 0..7 {
                    if r == 2 || r == 4 {
                        b.row(0, r * 2, 0, 3);
                        b.row(12, r * 2, 0, 3)
                    } else {
                        let width = [4, 8, 0, 9, 0, 8, 4][r as usize];
                        b.row(9 - width, r * 2, 0, width)
                    }
                }
                for (x, y, n) in [
                    (7, 0, 2),
                    (3, 2, 6),
                    (2, 4, 2),
                    (12, 4, 2),
                    (8, 6, 1),
                    (2, 8, 2),
                    (12, 8, 2),
                    (5, 10, 4),
                ] {
                    b.row(x, y, 1, n)
                }
                for (x, y, n) in [(7, 1, 2), (3, 5, 1), (13, 5, 1), (7, 10, 2)] {
                    b.row(x, y, 2, n)
                }
            } else {
                for (r, w) in [5, 7, 9, 3, 9, 7, 5].iter().enumerate() {
                    b.row(9 - w, r as i8 * 2, 0, *w)
                }
                for (x, y, n) in [(5, 0, 4), (3, 3, 6), (8, 6, 1), (3, 9, 6), (5, 12, 4)] {
                    b.row(x, y, 1, n)
                }
                for y in [2, 10] {
                    for x in [4, 8, 12] {
                        b.add(x, y, 2)
                    }
                }
            }
        } else {
            // 56+28+10+2, a four-tier terrace.
            for (r, w) in [6, 8, 6, 8, 8, 6, 8, 6].iter().enumerate() {
                b.row(8 - w, 2 * r as i8, 0, *w)
            }
            for (r, w) in [4, 6, 4, 4, 6, 4].iter().enumerate() {
                b.row(8 - w, 2 * r as i8 + 2, 1, *w)
            }
            for (x, y, n) in [(5, 3, 3), (4, 7, 4), (5, 11, 3)] {
                b.row(x, y, 2, n)
            }
            b.row(6, 7, 3, 2)
        }
        let pool: Vec<u8> = (0..b.len / 2).map(|i| (i % 12) as u8).collect();
        b.deal(pool);
        b
    }
    fn row(&mut self, x: i8, y: i8, z: i8, n: i8) {
        for i in 0..n {
            self.add(x + i * 2, y, z)
        }
    }
    fn add(&mut self, x: i8, y: i8, z: i8) {
        self.tiles[self.len] = Tile { x, y, z, kind: 0 };
        self.alive |= 1 << self.len;
        self.len += 1;
    }
    fn has(&self, i: usize) -> bool {
        i < self.len && self.alive & (1 << i) != 0
    }
    fn free(&self, i: usize) -> bool {
        if !self.has(i) {
            return false;
        }
        let a = self.tiles[i];
        let (mut left, mut right) = (false, false);
        for j in 0..self.len {
            if i == j || !self.has(j) {
                continue;
            }
            let b = self.tiles[j];
            let dx = b.x - a.x;
            if (b.y - a.y).abs() >= 2 {
                continue;
            }
            if b.z > a.z && dx.abs() < 2 {
                return false;
            }
            if a.z == b.z {
                left |= dx == -2;
                right |= dx == 2;
                if left && right {
                    return false;
                }
            }
        }
        true
    }
    fn possible(&self) -> Vec<usize> {
        (0..self.len).filter(|&i| self.free(i)).collect()
    }
    fn hint(&self) -> Option<(usize, usize)> {
        let v = self.possible();
        for (k, &a) in v.iter().enumerate() {
            for &b in &v[k + 1..] {
                if self.tiles[a].kind == self.tiles[b].kind {
                    return Some((a, b));
                }
            }
        }
        None
    }
    // Deal along a legal removal path, including during shuffles of a partially played game.
    fn deal(&mut self, mut pool: Vec<u8>) {
        let start = self.alive;
        self.mix(&mut pool);
        for attempt in 0..65 {
            self.alive = start;
            if attempt == 64 {
                // A tower of two tiles with no side exit may remain after a non-prescribed match.
                // Spread only the survivors into a flat, solvable board.
                let mut k = 0;
                for i in 0..self.len {
                    if self.has(i) {
                        let w = if self.len == 24 {
                            6
                        } else if self.len == 72 {
                            9
                        } else {
                            8
                        };
                        self.tiles[i].x = 2 * (k % w);
                        self.tiles[i].y = 2 * (k / w);
                        self.tiles[i].z = 0;
                        k += 1;
                    }
                }
            }
            for &kind in &pool {
                let mut open = self.possible();
                if open.len() < 2 {
                    break;
                }
                self.mix(&mut open);
                if attempt > 5 {
                    open.sort_by_key(|i| -self.tiles[*i].z);
                }
                for &i in &open[..2] {
                    self.tiles[i].kind = kind;
                    self.alive &= !(1 << i)
                }
            }
            if self.alive == 0 {
                self.alive = start;
                return;
            }
        }
        unreachable!()
    }
    fn reshuffle(&mut self) {
        let mut counts = [0u8; 12];
        let mut pool = Vec::new();
        for i in 0..self.len {
            if self.has(i) {
                counts[self.tiles[i].kind as usize] += 1;
            }
        }
        for (k, c) in counts.iter().enumerate() {
            for _ in 0..c / 2 {
                pool.push(k as u8)
            }
        }
        self.deal(pool);
    }
}
struct Game {
    b: Board,
    history: Vec<Board>,
    pick: u32,
    owner: u32,
    level: u32,
    theme: u32,
    number: u32,
}
impl Game {
    fn init(seed: u32, level: u32, theme: u32) -> Self {
        Self {
            b: Board::new(seed, level),
            history: vec![],
            pick: NONE,
            owner: 0,
            level,
            theme,
            number: 1,
        }
    }
    fn remember(&mut self) {
        if self.history.len() >= 60 {
            self.history.remove(0);
        }
        self.history.push(self.b);
    }
    fn apply(&mut self, op: u32, n: u32, who: u32) -> u32 {
        match op {
            0 => {
                let i = n as usize;
                if !self.b.has(i) {
                    return 0;
                }
                if !self.b.free(i) {
                    let a = self.b.tiles[i];
                    for j in 0..self.b.len {
                        let t = self.b.tiles[j];
                        if self.b.has(j)
                            && t.z > a.z
                            && (a.x - t.x).abs() < 2
                            && (a.y - t.y).abs() < 2
                        {
                            return 13;
                        }
                    }
                    return 2;
                }
                if self.pick == n {
                    self.pick = NONE;
                    return 3;
                }
                if self.pick != NONE
                    && self.b.tiles[self.pick as usize].kind == self.b.tiles[i].kind
                {
                    self.remember();
                    self.b.alive &= !((1 << self.pick) | (1 << n));
                    self.pick = NONE;
                    if self.b.alive == 0 {
                        return 6;
                    }
                    if self.b.hint().is_none() {
                        return 7;
                    }
                    return 5;
                }
                let old = self.pick;
                self.owner = who;
                self.pick = n;
                if old == NONE {
                    1
                } else {
                    4
                }
            }
            1 => {
                if let Some(b) = self.history.pop() {
                    self.b = b;
                    self.pick = NONE;
                    8
                } else {
                    0
                }
            }
            2 => {
                if self.b.alive == 0 {
                    return 0;
                }
                self.remember();
                self.b.reshuffle();
                self.pick = NONE;
                9
            }
            3 => {
                if n > 2 {
                    return 0;
                }
                self.theme = n;
                10
            }
            4 => {
                if n > 2 {
                    return 0;
                }
                self.level = n;
                self.number += 1;
                self.b = Board::new(self.b.seed.wrapping_add(12791), n);
                self.history.clear();
                self.pick = NONE;
                11
            }
            5 => {
                self.pick = NONE;
                12
            }
            _ => 0,
        }
    }
}
thread_local! {static G:RefCell<Game>=RefCell::new(Game::init(7,1,0));}
#[no_mangle]
pub extern "C" fn init(seed: u32, level: u32, theme: u32) {
    G.with(|g| *g.borrow_mut() = Game::init(seed, level.min(2), theme.min(2)))
}
#[no_mangle]
pub extern "C" fn act(op: u32, n: u32, who: u32) -> u32 {
    G.with(|g| g.borrow_mut().apply(op, n, who))
}
#[no_mangle]
pub extern "C" fn read(q: u32) -> u32 {
    G.with(|g| {
        let a = g.borrow();
        let b = &a.b;
        match q {
            0 => b.len as u32,
            1 => b.alive.count_ones() / 2,
            2 => a.pick,
            3 => a.owner,
            4 => a.history.len() as u32,
            5 => a.level,
            6 => a.theme,
            7 => a.number,
            8 => b.hint().map(|(i, j)| (i * 100 + j) as u32).unwrap_or(9999),
            100..=195 => {
                let j = q as usize - 100;
                if !b.has(j) {
                    return 0;
                }
                let t = b.tiles[j];
                1 + ((t.x as u32) << 1)
                    + ((t.y as u32) << 6)
                    + ((t.z as u32) << 11)
                    + ((t.kind as u32) << 13)
                    + ((b.free(j) as u32) << 18)
            }
            _ => 0,
        }
    })
}
