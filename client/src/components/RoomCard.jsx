import React, { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { BedDouble, Pencil, RotateCcw, Trash2, Users } from 'lucide-react';
import { Badge, IconButton } from './ui';

/**
 * A room card that flips to reveal amenities, occupants and admin actions.
 * Bed cells are read-only; the student's own bed is highlighted.
 */
export function RoomCard({ room, occupants = [], myBed = null, onEdit, onDelete }) {
  const [flipped, setFlipped] = useState(false);
  const reduced = useReducedMotion();
  const beds = Array.from({ length: room.capacity }, (_, index) => index + 1);
  const filledBeds = new Set(occupants.map((occupant) => occupant.bedNumber));

  return (
    <div
      className={`flip-card ${flipped ? 'is-flipped' : ''}`}
      onClick={() => setFlipped((value) => !value)}
      role="button"
      tabIndex={0}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          setFlipped((value) => !value);
        }
      }}
      aria-label={`Room ${room.block}-${room.roomNumber}, ${room.occupiedBeds} of ${room.capacity} beds occupied. Activate to see details.`}
    >
      <div className="flip-inner">
        <div className="flip-face">
          <div className="room-card-top">
            <div>
              <div className="room-code">
                {room.block}-{room.roomNumber}
              </div>
              <div className="room-hostel">
                {room.hostel.replace(' Hostel', '')} · Floor {room.floor} · {room.type}
              </div>
            </div>
            <Badge status={room.status} />
          </div>

          <div className="row-between" style={{ marginTop: 14 }}>
            <span className="tiny muted">
              {room.occupiedBeds} of {room.capacity} beds taken
            </span>
            <span className="tiny mono muted">{Math.round((room.occupiedBeds / room.capacity) * 100)}%</span>
          </div>

          <div className="bed-strip">
            {beds.map((bed) => (
              <span
                key={bed}
                className={`bed-cell ${filledBeds.has(bed) ? 'is-filled' : ''} ${
                  myBed === bed ? 'is-selected' : ''
                }`}
              >
                {myBed === bed ? 'You' : `B${bed}`}
              </span>
            ))}
          </div>

          <span className="flip-hint">
            <RotateCcw size={11} /> details
          </span>
        </div>

        <div className="flip-face flip-back">
          <div className="row-between">
            <strong style={{ fontSize: '0.82rem' }}>
              {room.hostel.replace(' Hostel', '')} · {room.block}-{room.roomNumber}
            </strong>
            <Badge status={room.status} dot={false} />
          </div>

          <div className="amenity-list">
            {(room.amenities || []).map((amenity) => (
              <span key={amenity} className="amenity">
                {amenity}
              </span>
            ))}
          </div>

          <div style={{ marginTop: 10, fontSize: '0.72rem', color: 'var(--text-muted)' }}>
            <div className="row" style={{ gap: 5 }}>
              <Users size={12} />
              {occupants.length
                ? occupants.map((occupant) => occupant.student?.name).filter(Boolean).join(', ')
                : 'No occupants yet'}
            </div>
            {room.notes ? (
              <p style={{ marginTop: 6, lineHeight: 1.4 }}>{room.notes}</p>
            ) : null}
          </div>

          <div className="row" style={{ marginTop: 'auto', justifyContent: 'space-between' }}>
            <span className="tiny muted" style={{ display: 'inline-flex', gap: 4, alignItems: 'center' }}>
              <BedDouble size={12} /> {room.capacity} beds
            </span>
            <span className="row" style={{ gap: 2 }} onClick={(event) => event.stopPropagation()}>
              {onEdit ? (
                <IconButton label={`Edit room ${room.block}-${room.roomNumber}`} icon={Pencil} size={14} onClick={() => onEdit(room)} />
              ) : null}
              {onDelete ? (
                <IconButton label={`Delete room ${room.block}-${room.roomNumber}`} icon={Trash2} size={14} onClick={() => onDelete(room)} />
              ) : null}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Grid wrapper with a stagger reveal. */
export function RoomGrid({ rooms, occupantsFor, myRoomId, myBed, onEdit, onDelete }) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      className="room-grid"
      initial={reduced ? false : 'hidden'}
      animate="show"
      variants={{ hidden: {}, show: { transition: { staggerChildren: 0.04 } } }}
    >
      <AnimatePresence initial={false}>
        {rooms.map((room) => (
          <motion.div
            key={room.id}
            variants={{
              hidden: { opacity: 0, y: 12 },
              show: { opacity: 1, y: 0 },
            }}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
          >
            <RoomCard
              room={room}
              occupants={occupantsFor ? occupantsFor(room.id) : []}
              myBed={room.id === myRoomId ? myBed : null}
              onEdit={onEdit}
              onDelete={onDelete}
            />
          </motion.div>
        ))}
      </AnimatePresence>
    </motion.div>
  );
}
