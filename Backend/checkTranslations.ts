import * as dotenv from 'dotenv';
import mongoose from 'mongoose';
import * as fs from 'fs';

dotenv.config();

mongoose.connect(process.env.MONGODB_URI as string)
    .then(async () => {
        const HerbSchema = new mongoose.Schema({}, { strict: false });
        const Herb = mongoose.model('Herb', HerbSchema);
        const herbs: any = await Herb.find({});

        let out = 'Total Herbs: ' + herbs.length + '\n';
        herbs.forEach((h: any) => {
            let translatedLangs = [];
            if (h.translations) {
                if (h.translations.te && Object.keys(h.translations.te).length > 5) translatedLangs.push('te');
                if (h.translations.hi && Object.keys(h.translations.hi).length > 5) translatedLangs.push('hi');
                if (h.translations.ta && Object.keys(h.translations.ta).length > 5) translatedLangs.push('ta');
                if (h.translations.ml && Object.keys(h.translations.ml).length > 5) translatedLangs.push('ml');
            }
            out += `${h.name}: ${translatedLangs.join(', ')}\n`;
        });

        fs.writeFileSync('db_out.txt', out, 'utf8');
        console.log('Done writing db_out.txt');
        process.exit(0);
    })
    .catch(err => {
        console.error(err);
        process.exit(1);
    });
