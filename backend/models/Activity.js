const mongoose = require("mongoose");

const activitySchema = new mongoose.Schema({
    // Référence à l'utilisateur propriétaire de l'activité
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "user",
        required: true
    },

    // Type d'activité - Liste déroulante standardisée
    activity_type: {
        type: String,
        required: true,
        enum: [
            'réunion_interne',
            'réunion_externe', 
            'formation',
            'mission_terrain',
            'télétravail',
            'rapport_rédaction',
            'analyse_données',
            'présentation',
            'audit',
            'planification',
            'évaluation',
            'entretien_individuel',
            'travail_bureau',
            'événement_institutionnel',
            'autre'
        ]
    },

    // Date de début
    start_date: {
        type: Date,
        required: true
    },

    // Heure de début
    start_time: {
        type: String, // Format "HH:MM"
        required: true
    },

    // Date de fin
    end_date: {
        type: Date,
        required: true
    },

    // Heure de fin
    end_time: {
        type: String, // Format "HH:MM"
        required: true
    },

    // Sujet de l'activité
    activity_subject: {
        type: String,
        required: true,
        maxlength: 500
    },

    // Description détaillée
    description: {
        type: String,
        maxlength: 2000
    },

    // Fichiers uploadés - MULTIPLES FICHIERS POSSIBLES
    uploads: [{
        filename: {
            type: String,
            required: true
        },
        file_url: {
            type: String,
            required: true
        },
        file_type: {
            type: String,
            enum: ['document', 'image', 'présentation', 'tableur', 'pdf', 'autre'],
            default: 'document'
        },
        file_size: {
            type: Number, // Taille en bytes
            required: true
        },
        upload_date: {
            type: Date,
            default: Date.now
        }
    }],

    // Notes complémentaires
    notes: {
        type: String,
        maxlength: 1000
    },

    // Liste des utilisateurs identifiés qui peuvent voir cette activité
    authorized_viewers: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: "user"
    }],

    // Visibilité de l'activité
    visibility: {
        type: String,
        enum: ['privé', 'public', 'utilisateurs_autorisés'],
        default: 'privé'
    },

    // Statut de publication
    is_published: {
        type: Boolean,
        default: false
    },

    // SYSTÈME DE LIKES
    likes: [{
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "user",
            required: true
        },
        liked_at: {
            type: Date,
            default: Date.now
        }
    }],

    // SYSTÈME DE COMMENTAIRES
    comments: [{
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "user",
            required: true
        },
        content: {
            type: String,
            required: true,
            maxlength: 1000
        },
        commented_at: {
            type: Date,
            default: Date.now
        },
        // Pour les réponses aux commentaires
        replies: [{
            user: {
                type: mongoose.Schema.Types.ObjectId,
                ref: "user",
                required: true
            },
            content: {
                type: String,
                required: true,
                maxlength: 1000
            },
            replied_at: {
                type: Date,
                default: Date.now
            }
        }]
    }],

    // Métriques d'engagement
    engagement_metrics: {
        likes_count: {
            type: Number,
            default: 0
        },
        comments_count: {
            type: Number,
            default: 0
        },
        views_count: {
            type: Number,
            default: 0
        }
    }

}, {
    timestamps: true
});

const Activity = mongoose.model("Activity", activitySchema);
module.exports = Activity;