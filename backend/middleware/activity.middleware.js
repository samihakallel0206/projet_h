const Activity = require('../models/Activity');

// Vérifier si l'utilisateur peut accéder à l'activité
const canAccessActivity = async (req, res, next) => {
    try {
        console.log('🟢 canAccessActivity middleware called for activity:', req.params.id);
        
        const activity = await Activity.findById(req.params.id);
        
        if (!activity) {
            console.log('❌ Activity not found');
            return res.status(404).json({ 
                success: false,
                errors: [{msg: "Activité non trouvée"}] 
            });
        }

        // Vérifier les permissions d'accès
        const isOwner = activity.user.toString() === req.user.id;
        const isPublic = activity.visibility === 'public';
        const isAuthorizedViewer = activity.visibility === 'utilisateurs_autorisés' && 
                                 activity.authorized_viewers.some(viewer => 
                                     viewer.toString() === req.user.id
                                 );
        const isAdmin = req.user.role === 'admin';

        console.log('🔐 Access check:', {
            isOwner,
            isPublic, 
            isAuthorizedViewer,
            isAdmin,
            visibility: activity.visibility
        });

        if (!isOwner && !isPublic && !isAuthorizedViewer && !isAdmin) {
            console.log('❌ Access denied for user:', req.user.id);
            return res.status(403).json({ 
                success: false,
                errors: [{msg: "Accès non autorisé à cette activité"}] 
            });
        }

        req.activity = activity;
        console.log('🟢 Activity access granted');
        next();
        
    } catch (error) {
        console.error('❌ canAccessActivity middleware error:', error.message);
        res.status(500).json({ 
            success: false,
            errors: [{msg: "Erreur lors de la vérification des droits d'accès"}] 
        });
    }
};

// Vérifier si l'utilisateur est propriétaire de l'activité
const isActivityOwner = async (req, res, next) => {
    try {
        console.log('🟢 isActivityOwner middleware called for activity:', req.params.id);
        
        const activity = await Activity.findById(req.params.id);
        
        if (!activity) {
            console.log('❌ Activity not found');
            return res.status(404).json({ 
                success: false,
                errors: [{msg: "Activité non trouvée"}] 
            });
        }

        const isOwner = activity.user.toString() === req.user.id;
        const isAdmin = req.user.role === 'admin';

        console.log('👑 Ownership check:', { isOwner, isAdmin });

        if (!isOwner && !isAdmin) {
            console.log('❌ User is not owner or admin');
            return res.status(403).json({ 
                success: false,
                errors: [{msg: "Vous n'êtes pas autorisé à modifier cette activité"}] 
            });
        }

        req.activity = activity;
        console.log('🟢 Activity ownership verified');
        next();
        
    } catch (error) {
        console.error('❌ isActivityOwner middleware error:', error.message);
        res.status(500).json({ 
            success: false,
            errors: [{msg: "Erreur lors de la vérification de propriété"}] 
        });
    }
};

// Valider les données de création d'activité
const validateActivityData = async (req, res, next) => {
    try {
        console.log('🟢 validateActivityData middleware called');
        
        const {
            main_activity_type,
            sub_activity_type,
            start_date,
            start_time,
            end_date,
            end_time,
            activity_subject
        } = req.body;

        // Vérifier les champs requis
        const requiredFields = [
            'main_activity_type',
            'sub_activity_type', 
            'start_date',
            'start_time',
            'end_date',
            'end_time',
            'activity_subject'
        ];

        const missingFields = requiredFields.filter(field => !req.body[field]);

        if (missingFields.length > 0) {
            console.log('❌ Missing required fields:', missingFields);
            return res.status(400).json({ 
                success: false,
                errors: [{msg: `Champs manquants: ${missingFields.join(', ')}`}] 
            });
        }

        // Valider le type d'activité principal
        const validMainTypes = [
            'administratif',
            'réunion',
            'formation', 
            'mission',
            'télétravail',
            'production',
            'audit',
            'événement',
            'autre'
        ];

        if (!validMainTypes.includes(main_activity_type)) {
            console.log('❌ Invalid main activity type:', main_activity_type);
            return res.status(400).json({ 
                success: false,
                errors: [{msg: "Type d'activité principal invalide"}] 
            });
        }

        // Valider les dates
        const startDateTime = new Date(`${start_date}T${start_time}`);
        const endDateTime = new Date(`${end_date}T${end_time}`);

        if (isNaN(startDateTime.getTime()) || isNaN(endDateTime.getTime())) {
            console.log('❌ Invalid date format');
            return res.status(400).json({ 
                success: false,
                errors: [{msg: "Format de date ou heure invalide"}] 
            });
        }

        if (endDateTime <= startDateTime) {
            console.log('❌ End date before start date');
            return res.status(400).json({ 
                success: false,
                errors: [{msg: "La date/heure de fin doit être après la date/heure de début"}] 
            });
        }

        // Valider la longueur du sujet
        if (activity_subject.length > 500) {
            console.log('❌ Activity subject too long');
            return res.status(400).json({ 
                success: false,
                errors: [{msg: "Le sujet de l'activité ne doit pas dépasser 500 caractères"}] 
            });
        }

        console.log('🟢 Activity data validation passed');
        next();
        
    } catch (error) {
        console.error('❌ validateActivityData middleware error:', error.message);
        res.status(500).json({ 
            success: false,
            errors: [{msg: "Erreur lors de la validation des données"}] 
        });
    }
};

// Vérifier les limites d'upload
const validateUploads = async (req, res, next) => {
    try {
        console.log('🟢 validateUploads middleware called');
        
        const { uploads } = req.body;

        if (!uploads || !Array.isArray(uploads)) {
            console.log('🟢 No uploads or empty array');
            return next();
        }

        // Limite du nombre de fichiers
        const maxFiles = 10;
        if (uploads.length > maxFiles) {
            console.log('❌ Too many files:', uploads.length);
            return res.status(400).json({ 
                success: false,
                errors: [{msg: `Maximum ${maxFiles} fichiers autorisés`}] 
            });
        }

        // Valider chaque fichier
        for (const [index, upload] of uploads.entries()) {
            if (!upload.filename || !upload.file_url) {
                console.log('❌ Invalid upload data at index:', index);
                return res.status(400).json({ 
                    success: false,
                    errors: [{msg: `Fichier ${index + 1}: nom ou URL manquant`}] 
                });
            }

            // Valider le type de fichier
            const validFileTypes = ['document', 'image', 'présentation', 'tableur', 'pdf', 'autre'];
            if (upload.file_type && !validFileTypes.includes(upload.file_type)) {
                console.log('❌ Invalid file type:', upload.file_type);
                return res.status(400).json({ 
                    success: false,
                    errors: [{msg: `Fichier ${index + 1}: type de fichier invalide`}] 
                });
            }

            // Limite de taille (optionnel - 10MB)
            const maxSize = 10 * 1024 * 1024; // 10MB en bytes
            if (upload.file_size && upload.file_size > maxSize) {
                console.log('❌ File too large:', upload.file_size);
                return res.status(400).json({ 
                    success: false,
                    errors: [{msg: `Fichier ${index + 1}: taille maximale dépassée (10MB)`}] 
                });
            }
        }

        console.log('🟢 Uploads validation passed');
        next();
        
    } catch (error) {
        console.error('❌ validateUploads middleware error:', error.message);
        res.status(500).json({ 
            success: false,
            errors: [{msg: "Erreur lors de la validation des fichiers"}] 
        });
    }
};

// Vérifier les permissions pour les commentaires
const canComment = async (req, res, next) => {
    try {
        console.log('🟢 canComment middleware called for activity:', req.params.id);
        
        const activity = await Activity.findById(req.params.id);
        
        if (!activity) {
            console.log('❌ Activity not found');
            return res.status(404).json({ 
                success: false,
                errors: [{msg: "Activité non trouvée"}] 
            });
        }

        // Vérifier si l'activité est publiée
        if (!activity.is_published) {
            console.log('❌ Activity not published');
            return res.status(403).json({ 
                success: false,
                errors: [{msg: "Impossible de commenter une activité non publiée"}] 
            });
        }

        // Vérifier les permissions d'accès (même logique que canAccessActivity)
        const isOwner = activity.user.toString() === req.user.id;
        const isPublic = activity.visibility === 'public';
        const isAuthorizedViewer = activity.visibility === 'utilisateurs_autorisés' && 
                                 activity.authorized_viewers.some(viewer => 
                                     viewer.toString() === req.user.id
                                 );

        if (!isOwner && !isPublic && !isAuthorizedViewer) {
            console.log('❌ User cannot comment on this activity');
            return res.status(403).json({ 
                success: false,
                errors: [{msg: "Vous n'êtes pas autorisé à commenter cette activité"}] 
            });
        }

        req.activity = activity;
        console.log('🟢 Comment permission granted');
        next();
        
    } catch (error) {
        console.error('❌ canComment middleware error:', error.message);
        res.status(500).json({ 
            success: false,
            errors: [{msg: "Erreur lors de la vérification des permissions de commentaire"}] 
        });
    }
};

module.exports = {
    canAccessActivity,
    isActivityOwner,
    validateActivityData,
    validateUploads,
    canComment
};