const mongoose = require('mongoose');

const GroupInviteSchema = new mongoose.Schema({
    inviteLink: {
        type: String,
        required: true,
        unique: true,
        trim: true
    },
    inviteCode: {
        type: String,
        required: true,
        unique: true
    },
    status: {
        type: String,
        enum: ['pending', 'joined', 'failed', 'expired'],
        default: 'pending'
    },
    //store sessionNumber in array as a "joinedBy" 
    // ex:-
    // joinedBy:[
    //     "919773289902",
    //     "919737273721"
    // ]
    joinedBy: {
        type: Array,
        default: []
    },
    country: {
        type: String,
        default: 'india'
    },
    errorMessage: {
        type: String,
        default: null
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model('GroupInvite', GroupInviteSchema);